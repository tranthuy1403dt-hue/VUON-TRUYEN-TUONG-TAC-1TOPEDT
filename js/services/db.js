(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var DB_NAME = 'InteractiveComicDB';
  var DB_VERSION = 1;
  var STORE_STORIES = 'stories';
  var STORE_MEDIA = 'media';

  var dbInstance = null;
  var activeUrlsByStory = new Map();

  function openDatabase() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (!global.indexedDB) {
      return Promise.reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
    }

    return new Promise(function (resolve, reject) {
      var request = global.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = function (event) {
        var db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_STORIES)) {
          db.createObjectStore(STORE_STORIES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          var mediaStore = db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
          mediaStore.createIndex('by_story', 'storyId', { unique: false });
        }
      };

      request.onsuccess = function (event) {
        dbInstance = event.target.result;
        resolve(dbInstance);
      };

      request.onerror = function () {
        reject(request.error || new Error('Không thể mở IndexedDB.'));
      };
    });
  }

  function revokeStoryUrls(storyId) {
    var list = activeUrlsByStory.get(storyId);
    if (list && list.length) {
      for (var i = 0; i < list.length; i += 1) {
        try {
          URL.revokeObjectURL(list[i]);
        } catch (e) {}
      }
    }
    activeUrlsByStory.delete(storyId);
  }

  function registerStoryUrl(storyId, url) {
    if (!activeUrlsByStory.has(storyId)) {
      activeUrlsByStory.set(storyId, []);
    }
    activeUrlsByStory.get(storyId).push(url);
  }

  function getAllFromStore(db, storeName) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(storeName, 'readonly');
      var store = tx.objectStore(storeName);
      var req = store.getAll();
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function getStoryMetaById(db, storyId) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_STORIES, 'readonly');
      var req = tx.objectStore(STORE_STORIES).get(storyId);
      req.onsuccess = function () { resolve(req.result || null); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function getMediaByStory(db, storyId) {
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_MEDIA, 'readonly');
      var store = tx.objectStore(STORE_MEDIA);
      var index = store.index('by_story');
      var req = index.getAll(storyId);
      req.onsuccess = function () { resolve(req.result || []); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function cloneCheckpointsWithUrls(checkpoints, quizUrlMap) {
    return (checkpoints || []).map(function (cp) {
      var copy = JSON.parse(JSON.stringify(cp));
      if (copy.imageMediaKey && quizUrlMap.has(copy.imageMediaKey)) {
        copy.imageUrl = quizUrlMap.get(copy.imageMediaKey);
      }
      if (copy.type === 'sequence' && Array.isArray(copy.items)) {
        copy.items = copy.items.map(function (it) {
          if (it.customMediaKey && quizUrlMap.has(it.customMediaKey)) {
            it.imageUrl = quizUrlMap.get(it.customMediaKey);
          }
          return it;
        });
      }
      return copy;
    });
  }

  function hydrateStory(storyMeta, mediaRows) {
    revokeStoryUrls(storyMeta.id);

    var coverUrl = '';
    var pageBlobMap = new Map();
    var quizUrlMap = new Map();

    for (var i = 0; i < mediaRows.length; i += 1) {
      var row = mediaRows[i];
      if (!row || !row.blob) continue;
      var objUrl = URL.createObjectURL(row.blob);
      registerStoryUrl(storyMeta.id, objUrl);
      if (row.kind === 'cover') {
        coverUrl = objUrl;
      } else if (row.kind === 'page') {
        pageBlobMap.set(row.pageIndex, objUrl);
      } else if (row.kind === 'quiz' && row.mediaKey) {
        quizUrlMap.set(row.mediaKey, objUrl);
      }
    }

    var pageMeta = storyMeta.pageMeta || [];
    var pages = [];
    if (coverUrl) {
      pages.push({
        index: 0,
        filename: storyMeta.coverFilename || 'bia',
        title: 'Trang bìa: ' + storyMeta.title,
        url: coverUrl,
        bubbles: []
      });
    }

    for (var j = 0; j < pageMeta.length; j += 1) {
      var meta = pageMeta[j];
      var pageUrl = pageBlobMap.get(meta.index) || '';
      pages.push({
        index: meta.index,
        filename: meta.filename || ('trang-' + meta.index),
        title: meta.title || ('Trang ' + meta.index),
        url: pageUrl,
        bubbles: Array.isArray(meta.bubbles) ? meta.bubbles : []
      });
    }

    if (!coverUrl && pages.length > 0) {
      coverUrl = pages[0].url;
    }

    return {
      id: storyMeta.id,
      isDefault: false,
      isCustom: true,
      dialogueMode: storyMeta.dialogueMode === 'dynamic-bubbles' ? 'dynamic-bubbles' : 'baked-image',
      createdAt: storyMeta.createdAt || Date.now(),
      title: storyMeta.title,
      subtitle: storyMeta.subtitle || '',
      author: storyMeta.author || 'Tác giả học đường',
      category: storyMeta.category || 'original',
      description: storyMeta.description || '',
      coverFilename: storyMeta.coverFilename || 'bia',
      coverUrl: coverUrl,
      totalContentPages: pageMeta.length,
      pages: pages,
      completionBadge: {
        title: 'Nhà Thám Hiểm Truyện Tranh',
        icon: '🌟📖',
        message: 'Tuyệt vời! Bạn đã đọc hết truyện và hoàn thành tất cả các thử thách tương tác!'
      },
      checkpoints: cloneCheckpointsWithUrls(storyMeta.checkpoints || [], quizUrlMap)
    };
  }

  async function init() {
    return openDatabase();
  }

  async function getAllCustomStories() {
    var db = await openDatabase();
    var stories = await getAllFromStore(db, STORE_STORIES);
    stories.sort(function (a, b) {
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    var hydrated = [];
    for (var i = 0; i < stories.length; i += 1) {
      var mediaRows = await getMediaByStory(db, stories[i].id);
      hydrated.push(hydrateStory(stories[i], mediaRows));
    }
    return hydrated;
  }

  async function getRawCustomStoryForEdit(storyId) {
    var db = await openDatabase();
    var storyMeta = await getStoryMetaById(db, storyId);
    if (!storyMeta) return null;

    var mediaRows = await getMediaByStory(db, storyId);
    var coverBlob = null;
    var pageBlobMap = new Map();
    var quizBlobs = new Map();

    for (var i = 0; i < mediaRows.length; i += 1) {
      var row = mediaRows[i];
      if (!row || !row.blob) continue;
      if (row.kind === 'cover') {
        coverBlob = row.blob;
      } else if (row.kind === 'page') {
        pageBlobMap.set(row.pageIndex, row.blob);
      } else if (row.kind === 'quiz' && row.mediaKey) {
        quizBlobs.set(row.mediaKey, { blob: row.blob, filename: row.filename || row.mediaKey });
      }
    }

    var pageItems = (storyMeta.pageMeta || []).map(function (pm) {
      return {
        index: pm.index,
        filename: pm.filename,
        title: pm.title,
        bubbles: Array.isArray(pm.bubbles) ? pm.bubbles : [],
        blob: pageBlobMap.get(pm.index) || null
      };
    }).filter(function (it) { return Boolean(it.blob); });

    return {
      storyMeta: storyMeta,
      coverBlob: coverBlob,
      pageItems: pageItems,
      quizBlobs: quizBlobs
    };
  }

  async function saveCustomStory(storyInput, coverBlob, pageItems, quizMediaMap) {
    var db = await openDatabase();
    var storyId = storyInput.id || ('custom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7));
    var existingMedia = await getMediaByStory(db, storyId);

    var pageMeta = pageItems.map(function (item, idx) {
      var pageNum = idx + 1;
      return {
        index: pageNum,
        filename: item.filename || ('trang-' + pageNum + '.jpg'),
        title: (item.title && item.title.trim()) ? item.title.trim() : ('Trang ' + pageNum),
        bubbles: Array.isArray(item.bubbles) ? item.bubbles : []
      };
    });

    var storyRecord = {
      id: storyId,
      isCustom: true,
      dialogueMode: storyInput.dialogueMode === 'dynamic-bubbles' ? 'dynamic-bubbles' : 'baked-image',
      createdAt: storyInput.createdAt || Date.now(),
      title: storyInput.title,
      subtitle: storyInput.subtitle || '',
      author: storyInput.author || 'Tác giả học đường',
      category: storyInput.category || 'original',
      description: storyInput.description || '',
      coverFilename: storyInput.coverFilename || 'bìa.jpg',
      totalContentPages: pageMeta.length,
      pageMeta: pageMeta,
      checkpoints: storyInput.checkpoints || []
    };

    return new Promise(function (resolve, reject) {
      var tx = db.transaction([STORE_STORIES, STORE_MEDIA], 'readwrite');
      var storyStore = tx.objectStore(STORE_STORIES);
      var mediaStore = tx.objectStore(STORE_MEDIA);

      // Xóa media cũ của storyId trước (hỗ trợ chế độ Sửa truyện sạch sẽ)
      for (var m = 0; m < existingMedia.length; m += 1) {
        mediaStore.delete(existingMedia[m].id);
      }

      storyStore.put(storyRecord);

      if (coverBlob) {
        mediaStore.put({
          id: storyId + '::cover',
          storyId: storyId,
          kind: 'cover',
          pageIndex: 0,
          filename: storyRecord.coverFilename,
          blob: coverBlob
        });
      }

      for (var i = 0; i < pageItems.length; i += 1) {
        var pageNum = i + 1;
        mediaStore.put({
          id: storyId + '::page::' + pageNum,
          storyId: storyId,
          kind: 'page',
          pageIndex: pageNum,
          filename: pageMeta[i].filename,
          blob: pageItems[i].blob
        });
      }

      if (quizMediaMap && typeof quizMediaMap.forEach === 'function') {
        quizMediaMap.forEach(function (entry, mediaKey) {
          if (!entry || !entry.blob) return;
          mediaStore.put({
            id: storyId + '::quiz::' + mediaKey,
            storyId: storyId,
            kind: 'quiz',
            mediaKey: mediaKey,
            pageIndex: -1,
            filename: entry.filename || mediaKey,
            blob: entry.blob
          });
        });
      }

      tx.oncomplete = async function () {
        try {
          var mediaRows = await getMediaByStory(db, storyId);
          resolve(hydrateStory(storyRecord, mediaRows));
        } catch (err) {
          reject(err);
        }
      };

      tx.onerror = function () {
        reject(tx.error || new Error('Không thể lưu truyện vào IndexedDB.'));
      };
    });
  }

  async function deleteCustomStory(storyId) {
    var db = await openDatabase();
    var mediaRows = await getMediaByStory(db, storyId);

    return new Promise(function (resolve, reject) {
      var tx = db.transaction([STORE_STORIES, STORE_MEDIA], 'readwrite');
      tx.objectStore(STORE_STORIES).delete(storyId);
      var mediaStore = tx.objectStore(STORE_MEDIA);
      for (var i = 0; i < mediaRows.length; i += 1) {
        mediaStore.delete(mediaRows[i].id);
      }
      tx.oncomplete = function () {
        revokeStoryUrls(storyId);
        resolve();
      };
      tx.onerror = function () {
        reject(tx.error || new Error('Không thể xóa truyện.'));
      };
    });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(reader.error); };
      reader.readAsDataURL(blob);
    });
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl).split(',');
    var mimeMatch = parts[0].match(/:(.*?);/);
    var mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    var binary = atob(parts[1] || '');
    var len = binary.length;
    var u8 = new Uint8Array(len);
    for (var i = 0; i < len; i += 1) {
      u8[i] = binary.charCodeAt(i);
    }
    return new Blob([u8], { type: mime });
  }

  async function exportAllCustomStoriesAsJson() {
    var db = await openDatabase();
    var stories = await getAllFromStore(db, STORE_STORIES);
    if (!stories.length) {
      return { empty: true, count: 0 };
    }

    var exportedStories = [];
    for (var i = 0; i < stories.length; i += 1) {
      var story = stories[i];
      var mediaRows = await getMediaByStory(db, story.id);
      var coverDataUrl = '';
      var pagesData = [];
      var quizMediaData = [];

      for (var j = 0; j < mediaRows.length; j += 1) {
        var row = mediaRows[j];
        if (!row.blob) continue;
        var dataUrl = await blobToDataUrl(row.blob);
        if (row.kind === 'cover') {
          coverDataUrl = dataUrl;
        } else if (row.kind === 'page') {
          pagesData.push({
            index: row.pageIndex,
            filename: row.filename,
            dataUrl: dataUrl
          });
        } else if (row.kind === 'quiz' && row.mediaKey) {
          quizMediaData.push({
            mediaKey: row.mediaKey,
            filename: row.filename,
            dataUrl: dataUrl
          });
        }
      }

      pagesData.sort(function (a, b) { return a.index - b.index; });
      exportedStories.push({
        story: story,
        coverDataUrl: coverDataUrl,
        pagesData: pagesData,
        quizMediaData: quizMediaData
      });
    }

    var payload = {
      app: 'InteractiveComicStorytelling',
      version: 3,
      exportedAt: new Date().toISOString(),
      stories: exportedStories
    };

    var jsonBlob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    var downloadUrl = URL.createObjectURL(jsonBlob);
    var anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = 'truyen-tranh-tuong-tac-backup.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 1500);

    return { empty: false, count: exportedStories.length };
  }

  async function importCustomStoriesFromJson(file) {
    var text = await file.text();
    var parsed = JSON.parse(text);
    if (!parsed || !Array.isArray(parsed.stories)) {
      throw new Error('File JSON không đúng định dạng sao lưu của ứng dụng.');
    }

    var importedCount = 0;
    for (var i = 0; i < parsed.stories.length; i += 1) {
      var bundle = parsed.stories[i];
      if (!bundle || !bundle.story || !Array.isArray(bundle.pagesData)) continue;

      var s = bundle.story;
      var freshId = 'custom-' + Date.now() + '-' + i + '-' + Math.random().toString(36).slice(2, 6);
      var coverBlob = bundle.coverDataUrl ? dataUrlToBlob(bundle.coverDataUrl) : null;
      var pageMeta = s.pageMeta || [];

      var pageItems = bundle.pagesData.map(function (p, idx) {
        var meta = pageMeta[idx] || {};
        return {
          filename: p.filename || meta.filename || ('trang-' + (idx + 1) + '.jpg'),
          title: meta.title || ('Trang ' + (idx + 1)),
          bubbles: Array.isArray(meta.bubbles) ? meta.bubbles : [],
          blob: dataUrlToBlob(p.dataUrl)
        };
      });

      var quizMediaMap = new Map();
      if (Array.isArray(bundle.quizMediaData)) {
        for (var q = 0; q < bundle.quizMediaData.length; q += 1) {
          var qm = bundle.quizMediaData[q];
          if (!qm || !qm.mediaKey || !qm.dataUrl) continue;
          quizMediaMap.set(qm.mediaKey, {
            filename: qm.filename || qm.mediaKey,
            blob: dataUrlToBlob(qm.dataUrl)
          });
        }
      }

      await saveCustomStory(
        {
          id: freshId,
          dialogueMode: s.dialogueMode === 'dynamic-bubbles' ? 'dynamic-bubbles' : 'baked-image',
          title: s.title || 'Truyện nhập từ sao lưu',
          subtitle: s.subtitle || '',
          author: s.author || 'Tác giả học đường',
          category: s.category || 'original',
          description: s.description || '',
          coverFilename: s.coverFilename || 'bìa.jpg',
          createdAt: s.createdAt || Date.now(),
          checkpoints: Array.isArray(s.checkpoints) ? s.checkpoints : []
        },
        coverBlob,
        pageItems,
        quizMediaMap
      );
      importedCount += 1;
    }

    return importedCount;
  }

  StoryApp.DB = {
    init: init,
    getAllCustomStories: getAllCustomStories,
    getRawCustomStoryForEdit: getRawCustomStoryForEdit,
    saveCustomStory: saveCustomStory,
    deleteCustomStory: deleteCustomStory,
    exportAllCustomStoriesAsJson: exportAllCustomStoriesAsJson,
    importCustomStoriesFromJson: importCustomStoriesFromJson,
    revokeStoryUrls: revokeStoryUrls
  };
})(window);
