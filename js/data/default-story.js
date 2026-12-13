(function (global) {
  'use strict';

  var StoryApp = (global.StoryApp = global.StoryApp || {});
  var encodeImagePath = StoryApp.Helpers.encodeImagePath;

  /* ============================================================================
   * BỘ TRUYỆN MẪU LOẠI 1: Ảnh không chữ + Bong bóng chat động trên web
   * Nạp từ thư mục images/cai-mun-nho-cua-vy/: bìa-00.jpg và trang-01.jpg -> trang-22.jpg
   * ============================================================================ */
  var vyPageDefs = [
    { filename: 'cai-mun-nho-cua-vy/bìa-00.jpg', title: 'Trang bìa: Cái Mụn Nhỏ Của Vy', bubbles: [] },
    {
      filename: 'cai-mun-nho-cua-vy/trang-01.jpg',
      title: 'Trang 1: Phát hiện bất ngờ trước gương',
      bubbles: [
        {
          id: 'vy-b-1-1',
          order: 1,
          type: 'thought',
          speaker: 'Vy',
          text: 'Ủa... trên mũi mình tự dưng mọc cái gì đỏ đỏ thế này?!',
          x: 86,
          y: 20,
          tail: 'left',
          maxWidth: 24
        },
        {
          id: 'vy-b-1-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Ôi không! Một nốt mụn to đùng ngay trước giờ đi học mất rồi!',
          x: 24,
          y: 85,
          tail: 'top-right',
          maxWidth: 30
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-02.jpg',
      title: 'Trang 2: Tiết trải nghiệm ngoài vườn hoa',
      bubbles: [
        {
          id: 'vy-b-2-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Hôm nay lớp mình cùng tham quan và chăm sóc vườn hoa trường nhé!',
          x: 86,
          y: 22,
          tail: 'left',
          maxWidth: 24
        },
        {
          id: 'vy-b-2-2',
          order: 2,
          type: 'thought',
          speaker: 'Vy',
          text: 'Phải che mũi lại thôi... lỡ các bạn nhìn thấy nốt mụn rồi cười thì sao...',
          x: 54,
          y: 12,
          tail: 'bottom-left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-03.jpg',
      title: 'Trang 3: Ánh mắt tinh ý của cô Lan',
      bubbles: [
        {
          id: 'vy-b-3-1',
          order: 1,
          type: 'speech',
          speaker: 'Bạn cùng lớp',
          text: 'Oa, hoa ở đây nở rực rỡ quá đi mất!',
          x: 20,
          y: 11,
          tail: 'bottom-left',
          maxWidth: 24
        },
        {
          id: 'vy-b-3-2',
          order: 2,
          type: 'thought',
          speaker: 'Cô Lan',
          text: 'Ơ kìa, sao hôm nay Vy cứ cúi gằm mặt và che mũi suốt thế nhỉ?',
          x: 87,
          y: 20,
          tail: 'left',
          maxWidth: 23
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-04.jpg',
      title: 'Trang 4: Lời hỏi thăm dịu dàng',
      bubbles: [
        {
          id: 'vy-b-4-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Vy ơi, em thấy trong người không khỏe hay có chuyện gì lo lắng à?',
          x: 86,
          y: 24,
          tail: 'left',
          maxWidth: 24
        },
        {
          id: 'vy-b-4-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Dạ... em không sao đâu ạ, chỉ là...',
          x: 47,
          y: 12,
          tail: 'bottom-right',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-05.jpg',
      title: 'Trang 5: Góc ghế đá tâm sự',
      bubbles: [
        {
          id: 'vy-b-5-1',
          order: 1,
          type: 'narration',
          speaker: '',
          text: 'Cô Lan khẽ mời Vy ra ghế đá dưới tán cây mát để trò chuyện riêng.',
          x: 22,
          y: 14,
          tail: 'none',
          maxWidth: 30
        },
        {
          id: 'vy-b-5-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Đừng ngại nhé Vy, em cứ kể cho cô nghe điều đang khiến em buồn đi.',
          x: 86,
          y: 28,
          tail: 'left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-06.jpg',
      title: 'Trang 6: Chia sẻ nỗi lo tuổi dậy thì',
      bubbles: [
        {
          id: 'vy-b-6-1',
          order: 1,
          type: 'speech',
          speaker: 'Vy',
          text: 'Cô ơi, sáng nay mặt em nổi mụn đỏ. Em sợ các bạn thấy sẽ chê em xấu...',
          x: 21,
          y: 16,
          tail: 'bottom-right',
          maxWidth: 28
        },
        {
          id: 'vy-b-6-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Tuổi dậy thì ai cũng có thể nổi mụn hết! Đi theo cô, cô chỉ cho em một thí nghiệm cực thú vị!',
          x: 86,
          y: 26,
          tail: 'left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-07.jpg',
      title: 'Trang 7: Thí nghiệm bình tưới hoa',
      bubbles: [
        {
          id: 'vy-b-7-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Em cầm bình nước có nắp đục lỗ nhỏ này và thử tưới cho luống hoa nhé!',
          x: 74,
          y: 16,
          tail: 'left',
          maxWidth: 32
        },
        {
          id: 'vy-b-7-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Dạ vâng, nhưng bình tưới cây thì liên quan gì đến mụn ạ?',
          x: 74,
          y: 48,
          tail: 'left',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-08.jpg',
      title: 'Trang 8: Quan sát chiếc nắp đục lỗ',
      bubbles: [
        {
          id: 'vy-b-8-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Em hãy quan sát kỹ những lỗ nhỏ li ti trên chiếc nắp màu xanh này nhé.',
          x: 74,
          y: 16,
          tail: 'left',
          maxWidth: 32
        },
        {
          id: 'vy-b-8-2',
          order: 2,
          type: 'thought',
          speaker: 'Vy',
          text: 'Nước bắt đầu chảy ra từ mấy lỗ nhỏ xíu trên nắp...',
          x: 74,
          y: 48,
          tail: 'left',
          maxWidth: 30
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-09.jpg',
      title: 'Trang 9: Phép so sánh với lỗ chân lông',
      bubbles: [
        {
          id: 'vy-b-9-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Mỗi lỗ nhỏ trên nắp giống như một lỗ chân lông trên làn da của chúng ta vậy đó!',
          x: 74,
          y: 22,
          tail: 'left',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-10.jpg',
      title: 'Trang 10: Dòng nước thông thoáng',
      bubbles: [
        {
          id: 'vy-b-10-1',
          order: 1,
          type: 'speech',
          speaker: 'Vy',
          text: 'Oa! Khi các lỗ sạch sẽ thông thoáng, nước phun ra thật đều và nhẹ nhàng!',
          x: 74,
          y: 15,
          tail: 'bottom-left',
          maxWidth: 32
        },
        {
          id: 'vy-b-10-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Đúng rồi! Làn da khỏe mạnh cũng tiết dầu tự nhiên thông thoáng hệt như vậy.',
          x: 75,
          y: 48,
          tail: 'left',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-11.jpg',
      title: 'Trang 11: Câu hỏi gợi mở của cô Lan',
      bubbles: [
        {
          id: 'vy-b-11-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Bây giờ em thử đoán xem: chuyện gì xảy ra nếu các lỗ nhỏ này bị bịt kín lại?',
          x: 78,
          y: 11,
          tail: 'left',
          maxWidth: 30
        },
        {
          id: 'vy-b-11-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Chắc nước sẽ không chảy ra được nữa phải không cô?',
          x: 83,
          y: 86,
          tail: 'top-left',
          maxWidth: 26
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-12.jpg',
      title: 'Trang 12: Nắm đất tượng trưng cho bụi bẩn',
      bubbles: [
        {
          id: 'vy-b-12-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Chính xác! Nắm đất này giống như bụi bẩn, mồ hôi và bã nhờn dư thừa ở tuổi dậy thì.',
          x: 74,
          y: 20,
          tail: 'left',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-13.jpg',
      title: 'Trang 13: Khi lỗ nhỏ bị phủ kín',
      bubbles: [
        {
          id: 'vy-b-13-1',
          order: 1,
          type: 'narration',
          speaker: '',
          text: 'Cô Lan rắc một lớp đất mịn phủ lên bề mặt các lỗ nhỏ của nắp bình...',
          x: 81,
          y: 18,
          tail: 'none',
          maxWidth: 28
        },
        {
          id: 'vy-b-13-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Khi dậy thì, tuyến bã nhờn hoạt động mạnh hơn cộng thêm bụi bẩn bám vào.',
          x: 20,
          y: 82,
          tail: 'top-right',
          maxWidth: 30
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-14.jpg',
      title: 'Trang 14: Hiện tượng "tắc đường"',
      bubbles: [
        {
          id: 'vy-b-14-1',
          order: 1,
          type: 'speech',
          speaker: 'Vy',
          text: 'Ơ! Nước bị nghẽn lại hết rồi cô ơi, chỉ nhỏ được vài giọt thôi!',
          x: 74,
          y: 16,
          tail: 'left',
          maxWidth: 32
        },
        {
          id: 'vy-b-14-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Đó chính là lúc lỗ chân lông bị "tắc đường" đấy Vy ạ.',
          x: 74,
          y: 48,
          tail: 'left',
          maxWidth: 30
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-15.jpg',
      title: 'Trang 15: Giải mã nguyên nhân gây mụn',
      bubbles: [
        {
          id: 'vy-b-15-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Khi bã nhờn và bụi bẩn bít kín lỗ chân lông, vi khuẩn sẽ sinh sôi và tạo thành nốt mụn sưng đỏ!',
          x: 23,
          y: 18,
          tail: 'bottom-right',
          maxWidth: 30
        },
        {
          id: 'vy-b-15-2',
          order: 2,
          type: 'thought',
          speaker: 'Vy',
          text: 'Thì ra mụn không phải vì mình xấu, mà là do lỗ chân lông bị bít tắc!',
          x: 82,
          y: 84,
          tail: 'top-left',
          maxWidth: 28
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-16.jpg',
      title: 'Trang 16: Suy nghĩ nảy ra trong đầu Vy',
      bubbles: [
        {
          id: 'vy-b-16-1',
          order: 1,
          type: 'thought',
          speaker: 'Vy',
          text: 'À! Hèn gì dạo này đi học nắng nóng ra nhiều mồ hôi, mình lại hay sờ tay lên mặt...',
          x: 13,
          y: 26,
          tail: 'right',
          maxWidth: 21
        },
        {
          id: 'vy-b-16-2',
          order: 2,
          type: 'thought',
          speaker: 'Vy',
          text: 'Thế muốn hết tắc thì chỉ cần lấy tay cạy mạnh lớp đất này ra nhỉ?',
          x: 85,
          y: 85,
          tail: 'top-left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-17.jpg',
      title: 'Trang 17: Ý định lấy tay ấn sạch nắp bình',
      bubbles: [
        {
          id: 'vy-b-17-1',
          order: 1,
          type: 'speech',
          speaker: 'Vy',
          text: 'Cô ơi, để em lấy tay ấn mạnh đẩy hết chỗ đất trên nắp ra cho nhanh nha!',
          x: 74,
          y: 16,
          tail: 'left',
          maxWidth: 32
        },
        {
          id: 'vy-b-17-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Khoan đã, em thử quan sát xem chuyện gì xảy ra nếu lấy tay ấn bùn nhé...',
          x: 74,
          y: 48,
          tail: 'left',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-18.jpg',
      title: 'Trang 18: Bài học khi dùng tay ấn mạnh',
      bubbles: [
        {
          id: 'vy-b-18-1',
          order: 1,
          type: 'narration',
          speaker: '',
          text: 'Khi Vy dùng ngón tay ấn mạnh, bùn không sạch đi mà còn lem nhem và bị nén sâu hơn vào các lỗ!',
          x: 78,
          y: 16,
          tail: 'none',
          maxWidth: 30
        },
        {
          id: 'vy-b-18-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Á! Tay em bẩn hết rồi mà bùn còn dính chặt sâu vào lỗ hơn nữa!',
          x: 78,
          y: 48,
          tail: 'left',
          maxWidth: 28
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-19.jpg',
      title: 'Trang 19: Vì sao không được tự ý nặn mụn',
      bubbles: [
        {
          id: 'vy-b-19-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Cạy hay nặn mụn bằng tay bẩn cũng y hệt vậy đó Vy! Vi khuẩn chui sâu hơn sẽ làm mụn sưng viêm và dễ để lại sẹo thâm.',
          x: 23,
          y: 84,
          tail: 'top-right',
          maxWidth: 34
        },
        {
          id: 'vy-b-19-2',
          order: 2,
          type: 'speech',
          speaker: 'Vy',
          text: 'Dạ, may quá cô nhắc em kịp thời! Vậy mình nên chăm da thế nào mới đúng ạ?',
          x: 85,
          y: 15,
          tail: 'bottom-left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-20.jpg',
      title: 'Trang 20: Nguyên tắc chăm sóc da khoa học',
      bubbles: [
        {
          id: 'vy-b-20-1',
          order: 1,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Tuyệt đối KHÔNG dùng tay bẩn sờ hay tự ý nặn mụn nhé!',
          x: 22,
          y: 84,
          tail: 'top-right',
          maxWidth: 32
        },
        {
          id: 'vy-b-20-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Hãy rửa mặt dịu nhẹ 2 lần mỗi ngày, uống đủ nước, ngủ sớm và hỏi bác sĩ da liễu nếu mụn nhiều.',
          x: 85,
          y: 16,
          tail: 'bottom-left',
          maxWidth: 24
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-21.jpg',
      title: 'Trang 21: Ghi nhớ bí quyết tự tin',
      bubbles: [
        {
          id: 'vy-b-21-1',
          order: 1,
          type: 'thought',
          speaker: 'Vy',
          text: 'Rửa mặt dịu nhẹ, giữ tay sạch, không nặn mụn, ăn ngủ điều độ — dễ nhớ quá!',
          x: 85,
          y: 15,
          tail: 'bottom-left',
          maxWidth: 24
        },
        {
          id: 'vy-b-21-2',
          order: 2,
          type: 'speech',
          speaker: 'Cô Lan',
          text: 'Và quan trọng nhất: mụn tuổi dậy thì là chuyện bình thường, đừng để nó làm mất đi nụ cười tự tin nhé!',
          x: 22,
          y: 84,
          tail: 'top-right',
          maxWidth: 32
        }
      ]
    },
    {
      filename: 'cai-mun-nho-cua-vy/trang-22.jpg',
      title: 'Trang 22: Nụ cười rạng rỡ của Vy',
      bubbles: [
        {
          id: 'vy-b-22-1',
          order: 1,
          type: 'speech',
          speaker: 'Vy',
          text: 'Em hiểu rồi cô Lan ơi! Từ giờ em sẽ chăm da đúng cách và không tự ti vì nốt mụn nhỏ nữa!',
          x: 85,
          y: 15,
          tail: 'bottom-left',
          maxWidth: 24
        },
        {
          id: 'vy-b-22-2',
          order: 2,
          type: 'narration',
          speaker: '',
          text: '✨ Hiểu về cơ thể mình là bước đầu tiên để lớn khôn thật tự tin và khỏe mạnh!',
          x: 25,
          y: 86,
          tail: 'none',
          maxWidth: 34
        }
      ]
    }
  ];

  var vyPages = vyPageDefs.map(function (item, idx) {
    return {
      index: idx,
      filename: item.filename,
      title: item.title,
      url: encodeImagePath(item.filename),
      bubbles: item.bubbles || []
    };
  });

  var vyStory = {
    id: 'cai-mun-nho-cua-vy',
    isDefault: true,
    isCustom: false,
    dialogueMode: 'dynamic-bubbles',
    title: 'Cái Mụn Nhỏ Của Vy',
    subtitle: 'Chăm da đúng cách • Hiểu về mụn • Tự tin hơn!',
    author: 'Vườn Truyện Tương Tác THCS',
    category: 'life-skills',
    description:
      'Sáng sớm soi gương, Vy bỗng phát hiện một nốt mụn đỏ trên mũi và trở nên rụt rè trong giờ trải nghiệm. Nhờ thí nghiệm bình tưới cây đầy thú vị của cô Lan, Vy khám phá ra bí mật của lỗ chân lông, lý do không được tự ý nặn mụn và học cách yêu thương làn da tuổi dậy thì.',
    coverFilename: 'cai-mun-nho-cua-vy/bìa-00.jpg',
    coverUrl: encodeImagePath('cai-mun-nho-cua-vy/bìa-00.jpg'),
    totalContentPages: 22,
    pages: vyPages,
    completionBadge: {
      title: 'Ngôi Sao Chăm Da Tự Tin',
      icon: '🌸✨',
      message:
        'Xuất sắc! Bạn đã cùng Vy giải mã bí mật làn da tuổi dậy thì, biết cách chăm sóc da khoa học và luôn giữ nụ cười tự tin!'
    },
    checkpoints: [
      {
        id: 'cp-vy-1',
        pageIndex: 6,
        type: 'mcq',
        badge: 'Chặng 1 • Tự tin tuổi dậy thì',
        question:
          'Khi sáng ngủ dậy thấy mọc một nốt mụn đỏ trên mặt như bạn Vy, suy nghĩ và cách ứng xử nào là tích cực nhất?',
        options: [
          'Cố tìm cách che kín mặt suốt cả ngày và tránh nói chuyện với bạn bè.',
          'Hiểu rằng nổi mụn ở tuổi dậy thì là hiện tượng sinh lý bình thường, bình tĩnh chăm sóc da đúng cách và chia sẻ với bố mẹ hoặc thầy cô.',
          'Lấy móng tay nặn ngay cho xẹp trước khi đến trường.',
          'Bỏ bữa sáng và không uống nước để da bớt tiết dầu.'
        ],
        correctIndex: 1,
        wrongReasons: [
          'Che kín mặt và thu mình khiến em tự ti, căng thẳng hơn và còn dễ làm da bí bách, nổi mụn nhiều hơn.',
          '',
          'Móng tay chứa rất nhiều vi khuẩn; tự ý nặn mụn sẽ đẩy chất bẩn vào sâu hơn, gây sưng viêm và dễ để lại sẹo thâm.',
          'Nhịn ăn và thiếu nước làm cơ thể mệt mỏi, da mất độ ẩm tự nhiên và càng tiết dầu bù trừ nhiều hơn.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 1 đến Trang 6',
          whyCorrect:
            'Ở lứa tuổi THCS, cơ thể bước vào giai đoạn dậy thì nên tuyến bã nhờn hoạt động mạnh hơn, việc xuất hiện một vài nốt mụn là điều hoàn toàn bình thường. Bình tĩnh tìm hiểu nguyên nhân và tâm sự với người lớn đáng tin cậy như cô Lan giúp em bớt lo âu.',
          skillTip:
            'Đừng để một nốt mụn nhỏ khiến em thu mình lại! Bạn bè và thầy cô quý mến em bởi sự tự tin, thân thiện chứ không đánh giá qua vài nốt mụn tuổi mới lớn.',
          takeaway:
            'Mụn tuổi dậy thì cũng là chuyện bình thường — hãy lắng nghe cơ thể và giữ tinh thần thoải mái!'
        }
      },
      {
        id: 'cp-vy-2',
        pageIndex: 15,
        type: 'mcq',
        badge: 'Chặng 2 • Giải mã lỗ chân lông',
        question:
          'Qua thí nghiệm bình tưới cây của cô Lan (Trang 7–15), nguyên nhân trực tiếp khiến lỗ chân lông hình thành mụn là gì?',
        options: [
          'Do da uống quá nhiều nước lọc mỗi ngày.',
          'Do lỗ chân lông tự nhiên không cho không khí đi qua.',
          'Do bã nhờn dư thừa kết hợp cùng bụi bẩn, tế bào chết làm bít tắc lỗ chân lông, khiến vi khuẩn sinh sôi gây viêm.',
          'Do đi ngoài nắng buổi sáng làm da tự mọc mụn ngay lập tức.'
        ],
        correctIndex: 2,
        wrongReasons: [
          'Uống đủ nước lọc giúp cơ thể và làn da khỏe mạnh, trao đổi chất tốt hơn chứ không gây nổi mụn.',
          'Lỗ chân lông khỏe mạnh luôn thông thoáng để tiết mồ hôi và bã nhờn tự nhiên, không hề bị đóng kín sẵn.',
          '',
          'Ánh nắng sáng không làm da lập tức mọc mụn; nguyên nhân trực tiếp gây mụn viêm là bã nhờn, bụi bẩn và tế bào chết bít tắc lỗ chân lông.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 7 đến Trang 15',
          whyCorrect:
            'Chiếc nắp bình tưới sạch tượng trưng cho lỗ chân lông thông thoáng. Khi đất cát (bụi bẩn, mồ hôi và bã nhờn dư thừa) phủ kín bề mặt, dòng chảy bị nghẽn lại — giống hệt lỗ chân lông bị bít tắc tạo môi trường cho vi khuẩn phát triển thành nốt mụn sưng đỏ.',
          skillTip:
            'Sau giờ học thể dục hoặc hoạt động ngoài trời ra nhiều mồ hôi, hãy rửa mặt nhẹ nhàng với nước sạch hoặc sữa rửa mặt dịu nhẹ phù hợp lứa tuổi.',
          takeaway:
            'Giữ lỗ chân lông sạch sẽ, thông thoáng là chìa khóa giúp làn da khỏe mạnh!'
        }
      },
      {
        id: 'cp-vy-3',
        pageIndex: 19,
        type: 'mcq',
        badge: 'Chặng 3 • Quy tắc chăm da an toàn',
        question:
          'Vì sao cô Lan khuyên Vy tuyệt đối không dùng tay bẩn cạy hoặc tự ý nặn nốt mụn đang sưng?',
        options: [
          'Vì tay chứa nhiều vi khuẩn và lực ấn mạnh dễ đẩy chất bẩn vào sâu hơn, làm mụn viêm nặng và dễ để lại sẹo thâm.',
          'Vì nặn mụn sẽ làm mặt bị sưng to vĩnh viễn không bao giờ xẹp.',
          'Vì chỉ có buổi tối mới được tự nặn mụn bằng tay.',
          'Vì da mặt không có khả năng tự phục hồi nếu chạm vào.'
        ],
        correctIndex: 0,
        wrongReasons: [
          '',
          'Da vẫn có khả năng tự lành theo thời gian nên không sưng vĩnh viễn, nhưng nặn mụn sai cách sẽ làm tổn thương mô da và để lại sẹo thâm lâu dài.',
          'Dù là ban ngày hay buổi tối, tự dùng tay nặn mụn đều mang vi khuẩn vào ổ mụn và gây nhiễm trùng.',
          'Da mặt vẫn tự phục hồi được nếu được vệ sinh và chăm sóc đúng cách; nguy cơ nằm ở vi khuẩn từ tay và lực ép làm vỡ nang lông.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 17 đến Trang 20',
          whyCorrect:
            'Ở Trang 18, khi Vy ấn ngón tay lên nắp bình phủ đất, bùn không sạch đi mà còn bị nén chặt sâu vào trong các lỗ. Tương tự, nặn mụn bằng tay bẩn khiến vi khuẩn xâm nhập sâu hơn vào mô da, gây sưng tấy, nhiễm trùng và để lại vết thâm, sẹo rỗ khó mờ.',
          skillTip:
            'Hãy nhớ 4 thói quen vàng: (1) Không đưa tay bẩn lên sờ/nặn mụn, (2) Rửa mặt dịu nhẹ 2 lần/ngày, (3) Uống đủ nước & ngủ trước 22h30, (4) Nhờ phụ huynh đưa đi khám bác sĩ da liễu nếu mụn viêm nhiều.',
          takeaway:
            'Bàn tay sạch tránh xa nốt mụn — chăm da nhẹ nhàng, khoa học mới giúp da mau lành!'
        }
      },
      {
        id: 'cp-vy-4',
        pageIndex: 22,
        type: 'sequence',
        badge: 'Chặng 4 • Sắp xếp hành trình hiểu về mụn',
        question:
          'Hãy sắp xếp 4 hình ảnh sau theo đúng trình tự hành trình khám phá của Vy và cô Lan từ lúc phát hiện mụn đến khi tự tin trở lại!',
        items: [
          {
            id: 'vy-seq-1',
            pageIndex: 1,
            caption: 'Vy soi gương phát hiện nốt mụn đỏ và lo lắng'
          },
          {
            id: 'vy-seq-2',
            pageIndex: 10,
            caption: 'Bình tưới thông thoáng giúp nước phun ra đều đặn'
          },
          {
            id: 'vy-seq-3',
            pageIndex: 15,
            caption: 'Bùn đất bít lỗ nắp giải thích nguyên nhân bít tắc gây mụn'
          },
          {
            id: 'vy-seq-4',
            pageIndex: 22,
            caption: 'Vy nắm vững cách chăm da đúng và mỉm cười tự tin'
          }
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Tổng kết hành trình',
          whyCorrect:
            'Mạch truyện đi qua 4 bước rõ ràng: (1) Vy lo lắng khi thấy mụn trước gương → (2) Cô Lan minh họa làn da khỏe mạnh qua bình tưới thông thoáng → (3) Thí nghiệm phủ đất giúp Vy hiểu cơ chế bít tắc lỗ chân lông → (4) Vy biết cách chăm sóc da khoa học và tự tin mỉm cười.',
          skillTip:
            'Khi gặp bất kỳ thay đổi mới nào của cơ thể tuổi dậy thì, đừng hoảng sợ hay nghe theo mẹo truyền miệng thiếu cơ sở — hãy tìm hiểu kiến thức khoa học từ thầy cô, bố mẹ và bác sĩ.',
          takeaway:
            'Chăm da đúng cách • Hiểu về mụn • Tự tin tỏa sáng mỗi ngày!'
        }
      }
    ]
  };

  /* ============================================================================
   * BỘ TRUYỆN MẪU LOẠI 2: Ảnh đã có sẵn lời thoại/bong bóng trên tranh
   * Nạp từ thư mục images/bao-ve-ban-than/: bìa-00.jpg và trang-01.jpg -> trang-15.jpg
   * ============================================================================ */
  var pageFiles = [
    { filename: 'bao-ve-ban-than/bìa-00.jpg', title: 'Trang bìa: Cơ thể của bạn – Quyền của bạn' },
    { filename: 'bao-ve-ban-than/trang-01.jpg', title: 'Trang 1: Chiếc áo chật và những ngượng ngùng' },
    { filename: 'bao-ve-ban-than/trang-02.jpg', title: 'Trang 2: Ranh giới vô hình' },
    { filename: 'bao-ve-ban-than/trang-03.jpg', title: 'Trang 3: Quy tắc đồ bơi (Vùng riêng tư)' },
    { filename: 'bao-ve-ban-than/trang-04.jpg', title: 'Trang 4: Phân biệt "đụng chạm an toàn" và "không an toàn"' },
    { filename: 'bao-ve-ban-than/trang-05.jpg', title: 'Trang 5: Chiếc bẫy của sự "thấu hiểu"' },
    { filename: 'bao-ve-ban-than/trang-06.jpg', title: 'Trang 6: Cái bẫy mang tên "Quà tặng và sự giúp đỡ"' },
    { filename: 'bao-ve-ban-than/trang-07.jpg', title: 'Trang 7: Kẻ săn mồi sau màn hình' },
    { filename: 'bao-ve-ban-than/trang-08.jpg', title: 'Trang 8: Áp lực từ "sự tò mò" của bạn bè' },
    { filename: 'bao-ve-ban-than/trang-09.jpg', title: 'Trang 9: Ranh giới trong tình cảm gà bông' },
    { filename: 'bao-ve-ban-than/trang-10.jpg', title: 'Trang 10: Khi kẻ xâm hại là người quen' },
    { filename: 'bao-ve-ban-than/trang-11.jpg', title: 'Trang 11: Quy tắc 3 bước: HÉT - CHẠY - KỂ' },
    { filename: 'bao-ve-ban-than/trang-12.jpg', title: 'Trang 12: Tìm kiếm "Người lớn tin cậy"' },
    { filename: 'bao-ve-ban-than/trang-13.jpg', title: 'Trang 13: Mạng lưới bảo vệ quanh ta' },
    { filename: 'bao-ve-ban-than/trang-14.jpg', title: 'Trang 14: Yêu thương cơ thể đang lớn' },
    { filename: 'bao-ve-ban-than/trang-15.jpg', title: 'Trang 15: Lời nhắn gửi cuối sách' }
  ];

  var pages = pageFiles.map(function (item, idx) {
    return {
      index: idx,
      filename: item.filename,
      title: item.title,
      url: encodeImagePath(item.filename)
    };
  });

  var safetyStory = {
    id: 'hanh-trinh-lon-khon-bao-ve-ban-than',
    isDefault: true,
    isCustom: false,
    dialogueMode: 'baked-image',
    title: 'Hành Trình Lớn Khôn & Bảo Vệ Bản Thân',
    subtitle: 'Cơ thể của bạn – Quyền của bạn: Hành trình lớn lên an toàn và hạnh phúc',
    author: '1TOPEDT - FIS HCMUS',
    category: 'life-skills',
    description:
      'Đồng hành cùng hai bạn học sinh THCS Minh và An khám phá những thay đổi kỳ diệu của tuổi dậy thì, xây dựng "Vòng tròn an toàn", nhận diện cạm bẫy ngoài đời lẫn trên mạng, và làm chủ Quy tắc 3 bước HÉT - CHẠY - KỂ cùng Tổng đài 111.',
    coverFilename: 'bao-ve-ban-than/bìa-00.jpg',
    coverUrl: encodeImagePath('bao-ve-ban-than/bìa-00.jpg'),
    totalContentPages: 15,
    pages: pages,
    completionBadge: {
      title: 'Hiệp Sĩ Bảo Vệ Bản Thân',
      icon: '🛡️🌟',
      message:
        'Xuất sắc! Bạn đã hoàn thành trọn vẹn hành trình lớn khôn, nắm vững Quy tắc Đồ Bơi, biết cách thoát cạm bẫy và ghi nhớ mạng lưới bảo vệ Tổng đài 111.'
    },
    checkpoints: [
      {
        id: 'cp-1',
        pageIndex: 3,
        type: 'mcq',
        badge: 'Chặng 1 • Quy tắc Đồ Bơi & Trực giác',
        question:
          'Nếu một người quen chỉ chạm vào vai, xoa đầu hoặc ôm eo em (không chạm vào vùng đồ bơi) nhưng em đột nhiên thấy rợn người, khó chịu và sợ hãi, em nên hiểu và làm gì?',
        options: [
          'Cố gắng chịu đựng cho lịch sự vì đó là người quen và họ không chạm vào vùng đồ bơi.',
          'Tin vào trực giác của mình: bất kỳ đụng chạm nào khiến em khó chịu hay sợ hãi đều là xâm phạm — em hoàn toàn có quyền từ chối và lùi ra xa.',
          'Im lặng bỏ qua và tự trách mình quá nhạy cảm.',
          'Chỉ cần tránh mặt họ lần sau, không cần nói gì với ai.'
        ],
        correctIndex: 1,
        wrongReasons: [
          'Lễ phép khác với chịu đựng: không ai được phép khiến em khó chịu hoặc sợ hãi dù là người quen hay không chạm vào vùng đồ bơi.',
          '',
          'Em không hề "nhạy cảm quá mức" — trực giác khó chịu là tín hiệu cảnh báo an toàn quan trọng giúp em tự bảo vệ mình.',
          'Nếu chỉ im lặng tránh mặt mà không phản ứng hay kể với người lớn tin cậy, hành vi xâm phạm có thể lặp lại với em hoặc bạn khác.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 2 & 3',
          whyCorrect:
            'Không chỉ vùng được đồ bơi che kín mới là vùng riêng tư! Như chị hướng dẫn đã nhấn mạnh ở Trang 3, trực giác của em chính là "chiếc chuông báo động nhạy bén nhất". Dù ở bất kỳ đâu trên cơ thể, nếu em thấy khó chịu hay sợ hãi, đó là dấu hiệu xâm phạm.',
          skillTip:
            'Hãy nhớ câu nói ở Trang 2: "Lễ phép khác với chịu đựng". Em có quyền từ chối rõ ràng ngay cả với người quen hay họ hàng nếu cảm thấy không an toàn.',
          takeaway:
            'Cơ thể của em là tài sản độc quyền của em — trực giác thấy bất an thì phải lên tiếng và giữ khoảng cách ngay!'
        }
      },
      {
        id: 'cp-2',
        pageIndex: 6,
        type: 'sequence',
        badge: 'Chặng 2 • Sắp xếp chuỗi bài học nhận diện cạm bẫy',
        question:
          'Hãy sắp xếp 4 hình ảnh sau theo đúng trình tự từ lúc học xây dựng ranh giới cá nhân đến cách nhận diện và từ chối các chiếc bẫy tinh vi trong đời sống!',
        items: [
          {
            id: 'seq1-1',
            pageIndex: 2,
            caption: 'Xây "Vòng tròn an toàn" & quyền đồng ý rõ ràng'
          },
          {
            id: 'seq1-2',
            pageIndex: 4,
            caption: 'Phân biệt đụng chạm an toàn & nhận diện "bí mật xấu"'
          },
          {
            id: 'seq1-3',
            pageIndex: 5,
            caption: 'Thoát chiếc bẫy đóng vai "người thấu hiểu" nhất thế giới'
          },
          {
            id: 'seq1-4',
            pageIndex: 6,
            caption: 'Từ chối vào không gian kín trước bẫy "quà tặng & giúp đỡ"'
          }
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 2 đến Trang 6',
          whyCorrect:
            'Mạch phòng vệ đi từ nhận thức bên trong đến hành động thực tế: (1) Vẽ "Vòng tròn an toàn" của riêng mình → (2) Phân biệt đụng chạm tốt/xấu và cảnh giác với lời dặn "đừng kể với mẹ" → (3) Nhận ra kẻ xấu hay đóng vai người thấu hiểu để dụ dỗ → (4) Kiên quyết không bước vào không gian kín một mình với người khác, dù là người quen.',
          skillTip:
            'Những bí mật làm em lo sợ, đau đớn hoặc xấu hổ KHÔNG BAO GIỜ là bí mật tốt. Khi được nhờ mang đồ vào chỗ vắng hoặc hứa tặng quà riêng, hãy dừng ở ngoài cửa và báo có người nhà/bạn bè đang đợi.',
          takeaway:
            'Nhận diện sớm cạm bẫy cảm xúc và giữ nguyên tắc "không vào không gian kín một mình" là lá chắn bảo vệ cực kỳ hiệu quả.'
        }
      },
      {
        id: 'cp-3',
        pageIndex: 7,
        type: 'mcq',
        badge: 'Chặng 3 • An toàn không gian mạng',
        question:
          'Một tài khoản người lạ trên mạng xã hội khen em xinh xắn, tỏ ra rất thân thiện rồi dụ em gửi một tấm ảnh mặc đồ ở nhà với lời hứa "chỉ xem 1 giây rồi xóa ngay". Em xử lý thế nào là an toàn nhất?',
        options: [
          'Gửi nhanh 1 tấm bằng chế độ xem 1 lần vì ứng dụng sẽ tự động xóa.',
          'Trò chuyện tiếp xem người đó có thật lòng không rồi mới quyết định.',
          'Tuyệt đối không gửi ảnh riêng tư; lập tức bấm Chặn, Báo cáo tài khoản đó và kể cho bố mẹ hoặc người lớn tin cậy.',
          'Tắt điện thoại đi ngủ và giữ kín chuyện này một mình.'
        ],
        correctIndex: 2,
        wrongReasons: [
          'Chế độ xem 1 lần vẫn có thể bị chụp màn hình hoặc quay lại bằng thiết bị khác; trên Internet nút Xóa không bao giờ đảm bảo an toàn tuyệt đối.',
          'Kẻ xấu trên mạng thường giả vờ quan tâm, khen ngợi để dụ dỗ kéo dài cuộc trò chuyện — càng tiếp tục nói chuyện càng dễ sập bẫy.',
          '',
          'Giữ kín một mình không ngăn được kẻ xấu tiếp tục nhắn tin quấy rối hoặc chuyển sang nhắm vào người khác; em cần báo ngay cho người lớn tin cậy.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 7',
          whyCorrect:
            'Trên mạng Internet, "nút Xóa không bao giờ thực sự tồn tại". Chỉ cần một cú nhấn gửi đi, kẻ xấu có thể chụp màn hình, quay video hoặc lưu lại ảnh để phát tán khắp nơi hoặc dùng làm công cụ đe dọa, tống tiền.',
          skillTip:
            'Hãy dùng ngay hai nút quyền lực trên màn hình: CHẶN (Block) và BÁO CÁO (Report), chụp lại bằng chứng tin nhắn nếu cần và báo ngay cho bố mẹ hoặc thầy cô.',
          takeaway:
            'Không gửi ảnh riêng tư cho bất kỳ ai qua mạng — dù họ hứa hẹn ngọt ngào đến đâu!'
        }
      },
      {
        id: 'cp-4',
        pageIndex: 10,
        type: 'mcq',
        badge: 'Chặng 4 • Ranh giới & Phá vỡ sự im lặng',
        question:
          'Qua tình huống ranh giới trong tình cảm gà bông (Trang 9) và tình huống bị người quen ôm chặt khiến em sợ hãi trong bữa tiệc gia đình (Trang 10), nguyên tắc cốt lõi nào giúp em tự bảo vệ mình?',
        options: [
          'Nếu quý mến ai đó thì phải chiều theo mọi yêu cầu của họ để không bị giận.',
          'Ở nơi đông người thân, nên im lặng chịu đựng để giữ hòa khí cho gia đình.',
          'Yêu quý là tôn trọng ranh giới, không bao giờ là ép buộc; sự im lặng chỉ bảo vệ kẻ xấu — cần dứt khoát từ chối hoặc tạo sự chú ý để thoát ra ngay.',
          'Chờ đến khi lớn hơn mới có quyền từ chối người lớn tuổi.'
        ],
        correctIndex: 2,
        wrongReasons: [
          'Tình cảm chân thành luôn đi cùng sự tôn trọng ranh giới; ép buộc làm điều em không muốn không phải là yêu quý.',
          'Im lặng để giữ hòa khí chính là điều kẻ xấu lợi dụng để tiếp tục xâm phạm ngay cả khi có nhiều người xung quanh.',
          '',
          'Trẻ em và học sinh ở mọi độ tuổi đều có toàn quyền bảo vệ cơ thể mình và nói "Không" trước mọi hành vi xâm phạm.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 9 & 10',
          whyCorrect:
            'Dù là bạn cùng trang lứa trong tình cảm tuổi teen hay người quen trong họ hàng, không ai có quyền ép buộc cơ thể em. Kẻ xấu thường lợi dụng tâm lý sợ mất lòng hoặc sợ bị chê "nhạy cảm quá mức" để tiếp tục hành vi.',
          skillTip:
            'Trong tình huống Trang 10, nhân vật nữ đã tạo tiếng động mạnh ("XOẢNG!") để thu hút sự chú ý của mọi người xung quanh và chạy ngay về phía mẹ. Phá vỡ sự im lặng là cách nhanh nhất để vô hiệu hóa kẻ xấu.',
          takeaway:
            'Sự im lặng chỉ bảo vệ kẻ xấu, tuyệt đối không bảo vệ nạn nhân!'
        }
      },
      {
        id: 'cp-5',
        pageIndex: 13,
        type: 'sequence',
        badge: 'Chặng 5 • Quy trình 4 bước ứng phó & Tìm trợ giúp',
        question:
          'Khi không may đối mặt với hành vi xâm hại, hãy sắp xếp 4 hình ảnh sau theo đúng quy trình 4 bước xử lý an toàn từ lúc thoát thân đến khi kết nối mạng lưới bảo vệ!',
        items: [
          {
            id: 'seq2-1',
            pageIndex: 10,
            caption: 'Phá vỡ sự im lặng, thoát khỏi tâm lý sợ mất lòng'
          },
          {
            id: 'seq2-2',
            pageIndex: 11,
            caption: 'Thực hành Quy tắc 3 bước: HÉT to – CHẠY an toàn – KỂ ngay'
          },
          {
            id: 'seq2-3',
            pageIndex: 12,
            caption: 'Không tự trách mình, dũng cảm kể với Người lớn tin cậy'
          },
          {
            id: 'seq2-4',
            pageIndex: 13,
            caption: 'Kích hoạt Mạng lưới bảo vệ & Tổng đài Quốc gia 111'
          }
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 10 đến Trang 13',
          whyCorrect:
            'Quy trình chuẩn gồm 4 bước liên hoàn: (1) Phá vỡ im lặng khi nhận ra hành vi sai trái → (2) Xoay cổ tay về phía ngón cái đối phương để giật thoát, HÉT rõ hành vi ("KHÔNG! BUÔNG TÔI RA!"), CHẠY tới nơi đông người/cửa hàng tiện lợi (sẵn sàng bỏ lại cặp sách nếu cần) → (3) Hiểu rằng lỗi hoàn toàn thuộc về kẻ xấu, kể ngay với mẹ/bố/người lớn tin cậy → (4) Kết nối mạng lưới gia đình, nhà trường và Tổng đài 111.',
          skillTip:
            'Nhớ mẹo tự vệ ở Trang 11: Khi bị nắm chặt cổ tay, đừng giằng co ngược lại mà hãy xoay mạnh cổ tay về phía NGÓN CÁI của đối phương — đó là điểm yếu nhất để thoát ra!',
          takeaway:
            'Ghi nhớ bộ ba hành động vàng: HÉT thật to – CHẠY đến nơi an toàn – KỂ lại ngay lập tức.'
        }
      },
      {
        id: 'cp-6',
        pageIndex: 15,
        type: 'mcq',
        badge: 'Chặng 6 • Mạng lưới bảo vệ & Thông điệp lớn khôn',
        question:
          'Ngoài bố mẹ và thầy cô, Tổng đài Quốc gia Bảo vệ Trẻ em hoạt động miễn phí 24/7 tại Việt Nam mà các bạn học sinh nên ghi nhớ và dán ở nơi dễ thấy có số là bao nhiêu?',
        options: [
          '113',
          '111',
          '115',
          '114'
        ],
        correctIndex: 1,
        wrongReasons: [
          '113 là số điện thoại khẩn cấp của lực lượng Công an, không phải Tổng đài chuyên trách bảo vệ trẻ em.',
          '',
          '115 là số điện thoại cấp cứu y tế, hỗ trợ vận chuyển và cấp cứu sức khỏe khẩn cấp.',
          '114 là số điện thoại cứu hỏa, phòng cháy chữa cháy và cứu nạn cứu hộ.'
        ],
        explanation: {
          decodeTitle: 'Góc Giải Mã & Bài Học Kỹ Năng — Trang 13, 14 & 15',
          whyCorrect:
            '111 là Tổng đài Quốc gia Bảo vệ Trẻ em tại Việt Nam — hoàn toàn miễn phí cước gọi, bảo mật thông tin và hoạt động 24/7 trên cả nước để lắng nghe, tư vấn và hỗ trợ kịp thời cho mọi trẻ em.',
          skillTip:
            'Hãy viết số 111 lên giấy nhớ và dán ở bàn học hoặc lưu vào danh bạ. Đồng thời hãy tự hào vì cơ thể đang lớn của em là một điều kỳ diệu — em không bao giờ phải chiến đấu một mình!',
          takeaway:
            'Cơ thể của bạn – Quyền của bạn. Hãy lớn lên tự tin, an toàn và hạnh phúc!'
        }
      }
    ]
  };

  StoryApp.DefaultStories = [vyStory, safetyStory];
  StoryApp.DefaultStory = vyStory;
})(window);
