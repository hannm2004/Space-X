// Dữ liệu học tập đi kèm bài, tra theo slug của bài: mục tiêu, điều cần nhớ và câu hỏi tự kiểm tra.
//
// Cố ý để trong mã giao diện, KHÔNG viết vào Markdown của bài: nội dung bài được cắt thành đoạn đưa vào nguồn của trợ lý
// AI, nên câu hỏi trắc nghiệm nằm trong bài sẽ khiến cả phương án sai thành "kiến thức" mà chatbot trích dẫn.
// Hệ quả: đáp án có trong gói mã gửi xuống trình duyệt. Đây là công cụ tự học, không phải bài thi; máy chủ không biết
// người học đã làm bài hay chưa và không lưu điểm.
//
// Mỗi câu chỉ dùng kiến thức nằm trong đúng bài của nó. sectionId là id tiêu đề (muc-...) để nút "Xem lại mục này"
// nhảy tới; lessonActivities.test.ts kiểm id đó có thật trong Markdown của bài.

export type QuizQuestion = {
  id: string
  prompt: string
  options: readonly [string, string, string, string]
  /** Chỉ số (0–3) của lựa chọn đúng. */
  answer: 0 | 1 | 2 | 3
  explanation: string
  /** Id tiêu đề trong bài để xem lại, ví dụ "muc-bang-truong-ban-ghi". */
  sectionId: string
}

export type LessonActivity = {
  /** 2–3 mục tiêu, hiện ở khung "Sau bài này bạn sẽ". */
  objectives: readonly string[]
  /** Đúng 3 điều cần nhớ, hiện cuối bài. */
  takeaways: readonly string[]
  /** Đúng 3 câu hỏi. */
  questions: readonly QuizQuestion[]
}

export const LESSON_ACTIVITIES: Readonly<Record<string, LessonActivity>> = {
  'he-dieu-hanh-lam-gi': {
    objectives: [
      'Nêu được bốn nhiệm vụ chính của hệ điều hành.',
      'Giải thích được vì sao phần mềm cần có hệ điều hành.',
      'Biết vì sao nên cập nhật hệ điều hành thường xuyên.',
    ],
    takeaways: [
      'Hệ điều hành là phần mềm chạy đầu tiên khi bật máy, đứng giữa phần cứng và các phần mềm khác.',
      'Bốn nhiệm vụ chính: quản lý tài nguyên, chạy chương trình, quản lý tệp, giao tiếp với người dùng.',
      'Cập nhật hệ điều hành để vá lỗi và lỗ hổng bảo mật, giữ máy an toàn.',
    ],
    questions: [
      {
        id: 'he-dieu-hanh-lam-gi-1',
        prompt:
          'Máy của bạn chỉ có một bộ xử lý nhưng bạn vừa nghe nhạc, vừa soạn văn bản, vừa tải tệp. Hệ điều hành giúp ba việc này chạy cùng lúc bằng cách nào?',
        options: [
          'Chỉ giữ việc quan trọng nhất chạy và tạm dừng hẳn hai việc còn lại.',
          'Bắt mỗi việc phải chờ việc trước chạy xong hoàn toàn rồi mới được bắt đầu.',
          'Chia thời gian xử lý thành các lát rất ngắn và luân phiên giữa các việc.',
          'Tự thêm một bộ xử lý vào máy mỗi khi có thêm một việc mới.',
        ],
        answer: 2,
        explanation:
          'Hệ điều hành chia thời gian xử lý thành các lát rất ngắn và chuyển qua lại giữa các việc, nhanh đến mức ta thấy chúng chạy đồng thời.',
        sectionId: 'muc-mot-vi-du-cu-the',
      },
      {
        id: 'he-dieu-hanh-lam-gi-2',
        prompt:
          'Bạn đổi tên một bản báo cáo rồi xóa một ảnh cũ trong thư mục. Đó là hệ điều hành đang làm nhiệm vụ nào?',
        options: [
          'Quản lý tệp.',
          'Chạy chương trình.',
          'Quản lý bộ xử lý.',
          'Vá lỗi bảo mật.',
        ],
        answer: 0,
        explanation:
          'Quản lý tệp là nhiệm vụ cho phép tạo, đổi tên, sao chép, xóa và tìm tệp trong thư mục.',
        sectionId: 'muc-bon-nhiem-vu-chinh',
      },
      {
        id: 'he-dieu-hanh-lam-gi-3',
        prompt: 'Máy báo có bản cập nhật hệ điều hành chưa cài. Lý do chính nên cài bản cập nhật đó là gì?',
        options: [
          'Để ổ đĩa có thêm nhiều chỗ trống.',
          'Để vá lỗi và lỗ hổng bảo mật của hệ điều hành.',
          'Để các phần mềm khác tự động đổi sang giao diện mới.',
          'Để máy không cần bộ nhớ khi chạy nhiều chương trình.',
        ],
        answer: 1,
        explanation:
          'Hệ điều hành cũng có lỗi và lỗ hổng bảo mật. Nhà phát hành gửi bản cập nhật để vá, nên cập nhật đều đặn giúp giữ máy an toàn.',
        sectionId: 'muc-cap-nhat-he-dieu-hanh',
      },
    ],
  },

  'tep-va-thu-muc': {
    objectives: [
      'Phân biệt được tệp và thư mục.',
      'Đọc được đường dẫn tuyệt đối và đường dẫn tương đối.',
      'Biết cách đặt tên tệp và sao lưu tệp quan trọng.',
    ],
    takeaways: [
      'Tệp là đơn vị lưu dữ liệu có tên; thư mục chứa tệp và các thư mục con, tạo thành cây thư mục.',
      'Đường dẫn tuyệt đối bắt đầu từ gốc ổ đĩa; đường dẫn tương đối tính từ thư mục đang đứng.',
      'Sao lưu tệp quan trọng sang ít nhất một nơi khác, vì tệp chỉ có một bản sẽ mất khi ổ đĩa hỏng.',
    ],
    questions: [
      {
        id: 'tep-va-thu-muc-1',
        prompt:
          'Tệp bao-cao.pdf có đường dẫn tuyệt đối C:\\Hoc-tap\\Tin-hoc\\du-an\\bao-cao.pdf. Bạn đang đứng ở thư mục Tin-hoc. Đường dẫn tương đối từ thư mục Tin-hoc tới tệp là gì?',
        options: [
          'C:\\Hoc-tap\\Tin-hoc\\du-an\\bao-cao.pdf',
          'Tin-hoc\\bao-cao.pdf',
          'bao-cao.pdf\\du-an',
          'du-an\\bao-cao.pdf',
        ],
        answer: 3,
        explanation:
          'Đường dẫn tương đối tính từ thư mục đang đứng (Tin-hoc), nên chỉ cần đi vào du-an rồi tới bao-cao.pdf. Dòng bắt đầu từ ổ C là đường dẫn tuyệt đối.',
        sectionId: 'muc-duong-dan',
      },
      {
        id: 'tep-va-thu-muc-2',
        prompt:
          'Bạn muốn có thêm một bản bài tập ở thư mục khác, nhưng bản cũ vẫn phải còn nguyên ở chỗ cũ. Nên chọn thao tác nào?',
        options: ['Di chuyển', 'Sao chép', 'Đổi tên', 'Xóa'],
        answer: 1,
        explanation:
          'Sao chép tạo thêm một bản ở nơi khác và giữ nguyên bản gốc. Di chuyển thì nơi cũ không còn tệp.',
        sectionId: 'muc-cac-thao-tac-thuong-lam',
      },
      {
        id: 'tep-va-thu-muc-3',
        prompt:
          'Bài tập cuối kỳ của bạn chỉ có một bản duy nhất trên ổ đĩa của máy. Nên làm gì để tránh mất dữ liệu?',
        options: [
          'Để tệp ngay ở màn hình nền cho lúc nào cũng nhìn thấy nó.',
          'Chép thêm một bản sang ổ đĩa ngoài hoặc dịch vụ trực tuyến.',
          'Xóa các bản cũ đi để thư mục gọn và không bị nhầm lẫn.',
          'Đổi tên tệp thành bao-cao-moi-nhat-that-su.docx cho dễ nhận ra.',
        ],
        answer: 1,
        explanation:
          'Một tệp chỉ có một bản sẽ mất khi ổ đĩa hỏng. Sao lưu sang nơi thứ hai là thói quen cần có với tệp quan trọng.',
        sectionId: 'muc-thoi-quen-tot',
      },
    ],
  },

  'co-so-du-lieu-la-gi': {
    objectives: [
      'Nêu được vấn đề khi dữ liệu lưu rời rạc trong nhiều tệp.',
      'Phân biệt được bảng, trường và bản ghi.',
      'Giải thích được khóa chính dùng để làm gì.',
    ],
    takeaways: [
      'Cơ sở dữ liệu là tập hợp dữ liệu có tổ chức; phần mềm quản lý nó gọi là hệ quản trị cơ sở dữ liệu.',
      'Trong bảng, mỗi cột là một trường và mỗi hàng là một bản ghi.',
      'Khóa chính là trường có giá trị không trùng ở mọi bản ghi, dùng để nhận ra duy nhất một bản ghi.',
    ],
    questions: [
      {
        id: 'co-so-du-lieu-la-gi-1',
        prompt:
          'Bảng học sinh có các cột ma_hs, ho_ten, lop, diem_tb và ba hàng dữ liệu (HS01, HS02, HS03). Bảng có bao nhiêu trường và bao nhiêu bản ghi?',
        options: [
          '3 trường và 4 bản ghi.',
          '4 trường và 4 bản ghi.',
          '4 trường và 3 bản ghi.',
          '7 trường và 3 bản ghi.',
        ],
        answer: 2,
        explanation:
          'Mỗi cột là một trường nên có 4 trường; mỗi hàng dữ liệu là một bản ghi nên có 3 bản ghi. Hàng tên cột không phải bản ghi.',
        sectionId: 'muc-bang-truong-ban-ghi',
      },
      {
        id: 'co-so-du-lieu-la-gi-2',
        prompt: 'Vì sao không nên chọn ho_ten làm khóa chính của bảng học sinh?',
        options: [
          'Vì họ tên viết bằng chữ, còn khóa chính của bảng bắt buộc phải là số nguyên.',
          'Vì có thể có hai học sinh trùng họ tên nên không phân biệt được bản ghi.',
          'Vì cột chứa chữ không được phép dùng để nhận ra các bản ghi khác nhau.',
          'Vì họ tên của học sinh thường dài hơn mã học sinh nên tốn bộ nhớ hơn.',
        ],
        answer: 1,
        explanation:
          'Khóa chính phải có giá trị không trùng ở mọi bản ghi. Họ tên có thể trùng, còn ma_hs thì mỗi học sinh một mã.',
        sectionId: 'muc-bang-truong-ban-ghi',
      },
      {
        id: 'co-so-du-lieu-la-gi-3',
        prompt:
          'Thư viện ghi sách mượn vào nhiều tệp văn bản. Cùng một bạn lúc ghi "Nguyễn Lan", lúc ghi "Lan Nguyễn". Đây là vấn đề nào của dữ liệu rời rạc?',
        options: [
          'Dữ liệu bị trùng lặp và dễ mâu thuẫn.',
          'Tệp bị đổi sai phần mở rộng.',
          'Thiếu phân quyền truy cập cho nhiều người dùng.',
          'Bảng có quá nhiều trường.',
        ],
        answer: 0,
        explanation:
          'Cùng một thông tin nằm ở nhiều nơi với cách viết khác nhau thì dữ liệu bị trùng lặp và dễ mâu thuẫn; sửa một chỗ còn phải sửa các chỗ khác.',
        sectionId: 'muc-van-de-cua-du-lieu-roi-rac',
      },
    ],
  },

  'thuat-toan-tim-kiem-tuan-tu-va-nhi-phan': {
    objectives: [
      'Mô tả được cách hoạt động của tìm kiếm tuần tự và tìm kiếm nhị phân.',
      'Biết điều kiện để dùng tìm kiếm nhị phân.',
      'So sánh được số bước của hai cách tìm kiếm.',
    ],
    takeaways: [
      'Tìm kiếm tuần tự xem lần lượt từng phần tử và dùng được cho mọi danh sách.',
      'Tìm kiếm nhị phân cần danh sách đã sắp xếp tăng dần, mỗi bước loại bỏ một nửa danh sách.',
      'Với 1000 phần tử, nhị phân cần khoảng 10 bước, trong khi tuần tự có thể cần đến 1000 bước.',
    ],
    questions: [
      {
        id: 'thuat-toan-tim-kiem-tuan-tu-va-nhi-phan-1',
        prompt: 'Danh sách [7, 3, 9, 1, 5] chưa được sắp xếp. Có thể dùng tìm kiếm nhị phân ngay trên danh sách này không?',
        options: [
          'Có, vì danh sách chỉ có vài phần tử.',
          'Có, vì tìm kiếm nhị phân dùng được cho mọi danh sách.',
          'Không, vì tìm kiếm nhị phân chỉ tìm được số lớn nhất.',
          'Không, vì danh sách phải được sắp xếp tăng dần trước.',
        ],
        answer: 3,
        explanation:
          'Tìm kiếm nhị phân so với phần tử ở giữa rồi loại một nửa, nên chỉ đúng khi danh sách đã sắp xếp tăng dần.',
        sectionId: 'muc-tim-kiem-nhi-phan',
      },
      {
        id: 'thuat-toan-tim-kiem-tuan-tu-va-nhi-phan-2',
        prompt:
          'Tìm 23 trong [2, 5, 8, 12, 16, 23, 38, 56, 72, 91] bằng nhị phân. Bước đầu lo = 0, hi = 9, mid = 4, phần tử ở giữa là 16. Bước tiếp theo là gì?',
        options: [
          'Bỏ nửa phải, đặt hi = 3.',
          'Kết luận đã tìm thấy 23 ở vị trí 4.',
          'Giữ nguyên lo = 0 và chỉ đổi mid.',
          'Bỏ nửa trái, đặt lo = 5.',
        ],
        answer: 3,
        explanation:
          '16 nhỏ hơn 23 nên 23 chỉ có thể nằm ở bên phải. Bỏ nửa trái bằng cách đặt lo = mid + 1 = 5.',
        sectionId: 'muc-chay-tay',
      },
      {
        id: 'thuat-toan-tim-kiem-tuan-tu-va-nhi-phan-3',
        prompt:
          'Danh sách 1000 phần tử chưa sắp xếp và bạn chỉ cần tìm một giá trị, một lần. Cách nào dùng được ngay?',
        options: [
          'Tìm kiếm nhị phân, vì chỉ cần khoảng 10 bước là xong.',
          'Tìm kiếm tuần tự, vì không cần sắp xếp danh sách trước.',
          'Cả hai cách đều không dùng được khi danh sách chưa sắp xếp.',
          'Cả hai cách đều cần đúng 1000 bước để tìm ra giá trị.',
        ],
        answer: 1,
        explanation:
          'Tìm kiếm tuần tự dùng được cho mọi danh sách. Nhị phân nhanh hơn nhưng đổi lại phải sắp xếp danh sách trước, nên với một lần tìm thì chưa chắc có lợi.',
        sectionId: 'muc-so-sanh',
      },
    ],
  },

  'trang-web-co-ban-voi-html': {
    objectives: [
      'Nêu được HTML dùng để làm gì.',
      'Nhận ra bộ khung của một trang HTML và vai trò của head, body.',
      'Phân biệt được vai trò của HTML và CSS.',
    ],
    takeaways: [
      'HTML mô tả nội dung và cấu trúc của trang web bằng các thẻ; nó không phải ngôn ngữ lập trình.',
      'Thẻ head chứa thông tin về trang, thẻ body chứa nội dung hiển thị.',
      'HTML nói trang có gì, CSS nói trang trông thế nào.',
    ],
    questions: [
      {
        id: 'trang-web-co-ban-voi-html-1',
        prompt:
          'Trong bộ khung ví dụ, trang hiển thị dòng chữ "Xin chào". Bạn muốn đổi thành "Chào bạn". Nên sửa ở phần nào của tệp?',
        options: [
          'Trong thẻ body, ở thẻ h1.',
          'Trong thẻ title ở phần head.',
          'Ở thẻ meta charset.',
          'Ở dòng DOCTYPE đầu tệp.',
        ],
        answer: 0,
        explanation:
          'Nội dung hiển thị nằm trong body; dòng "Xin chào" là thẻ h1 ở đó. Thẻ title ở head chỉ là tiêu đề trên thẻ trình duyệt.',
        sectionId: 'muc-bo-khung-cua-mot-trang',
      },
      {
        id: 'trang-web-co-ban-voi-html-2',
        prompt:
          'Trang có một ảnh minh họa và bạn muốn người dùng trình đọc màn hình cũng biết ảnh nói về điều gì. Nên làm gì?',
        options: [
          'Đặt thẻ img vào trong phần head của trang.',
          'Dùng thẻ a thay cho thẻ img để chèn ảnh.',
          'Viết mô tả ảnh vào thuộc tính alt của thẻ img.',
          'Đặt tên tệp ảnh bằng chữ in hoa để trình đọc dễ nhận ra.',
        ],
        answer: 2,
        explanation:
          'Thuộc tính alt của thẻ img mô tả ảnh cho người dùng trình đọc màn hình.',
        sectionId: 'muc-cac-the-thuong-dung',
      },
      {
        id: 'trang-web-co-ban-voi-html-3',
        prompt:
          'Bạn muốn đổi màu chữ và cỡ chữ cả trang mà không phải sửa nội dung. Phần việc đó thuộc về công cụ nào?',
        options: [
          'HTML, vì HTML quyết định màu sắc của từng thẻ.',
          'CSS, vì CSS nói trang trông thế nào.',
          'Thẻ head, vì mọi thông tin về trang nằm ở đó.',
          'Thẻ title, vì nó đặt tên cho trang.',
        ],
        answer: 1,
        explanation:
          'HTML nói trang có gì, còn CSS nói trang trông thế nào: màu sắc, cỡ chữ, bố cục. Tách hai phần giúp đổi giao diện mà không sửa nội dung.',
        sectionId: 'muc-html-va-css',
      },
    ],
  },
}

export function getLessonActivity(slug: string): LessonActivity | undefined {
  return Object.hasOwn(LESSON_ACTIVITIES, slug) ? LESSON_ACTIVITIES[slug] : undefined
}
