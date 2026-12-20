// =====================================================================
// GÓI NỘI DUNG SONG NGỮ – TOÁN 10 (KNTT) – CHUYÊN ĐỀ 1 – BÀI 1: HỆ PHƯƠNG TRÌNH BẬC NHẤT BA ẨN
// Chuyên đề học tập Toán 10 · SGK trang 5–14 (số trang in ở chân trang)
// Mọi chuỗi có dạng { vi, en }. Công thức LaTeX trong $...$ (nội tuyến) hoặc $$...$$ (khối).
// Dùng String.raw nên chỉ cần MỘT dấu gạch chéo ngược: \dfrac, \mathbb{R}, \left\{ ...
// Dấu phẩy thập phân tiếng Việt viết 0{,}03 (để KaTeX không chèn khoảng trắng); tiếng Anh viết 0.03.
// Không dùng ký hiệu đô-la liền sau bằng dấu ngoặc nhọn mở trong chuỗi. Xuống dòng thật = tách bước / dòng.
// Phiên âm IPA trong GLOSSARY KHÔNG dùng ký tự tổ hợp (combining) để không lỗi font trên điện thoại.
// Hệ phương trình được dựng bằng hàm sv(...) / se(...) / svr(...) ở ngay bên dưới (đã có sẵn trong file này).
// =====================================================================

export type Bi = { vi: string; en: string };
const r = String.raw;
const T = (vi: string, en: string): Bi => ({ vi, en });

export type Level = 'basic' | 'standard' | 'advanced'; // Cơ bản / Chuẩn / Nâng cao
export type Curve = { expr: string; from: number; to: number; openFrom?: boolean; openTo?: boolean };
export type Plot = { title: Bi; xRange: [number, number]; yRange: [number, number]; curves: Curve[] };

// ---------------------------------------------------------------------
// HÀM DỰNG HỆ PHƯƠNG TRÌNH (KaTeX, dạng array, thẳng cột theo ẩn)
//  - rows: mỗi hàng là [a, b, c, d] ứng với a·x + b·y + c·z = d (số hoặc chuỗi như '0,03').
//  - Hệ số 0 → bỏ trống ô (dạng tam giác / hình thang nhìn rõ). Hệ số ±1 → không viết số 1.
//  - Dấu phẩy thập phân: tiếng Việt 0{,}03; tiếng Anh 0.03.
//  - sv(rows): khối $$...$$ tiếng Việt · se(rows): khối $$...$$ tiếng Anh · svr(lines): hệ viết tay (mỗi dòng một phương trình)
// ---------------------------------------------------------------------
export type Cell = number | string;
const _val = (c: Cell): number => (typeof c === 'number' ? c : parseFloat(String(c).replace(',', '.')));
const _abs = (c: Cell, lang: 'vi' | 'en'): string => {
  const s = String(c).replace(/^[-+\u2212]/, '');
  return lang === 'vi' ? s.replace(/[.,]/g, '{,}') : s.replace(',', '.');
};
const sysTex = (rows: Cell[][], lang: 'vi' | 'en', vars: string[] = ['x', 'y', 'z']): string => {
  const body = rows.map((row) => {
    const cells: string[] = [];
    let first = true;
    for (let j = 0; j < 3; j++) {
      const v = _val(row[j]);
      let cell = '';
      if (v !== 0) {
        const a = _abs(row[j], lang);
        const term = (a === '1' ? '' : a) + vars[j];
        const neg = v < 0;
        cell = first ? (neg ? '-' : '') + term : '{}' + (neg ? '-' : '+') + term;
        first = false;
      }
      cells.push((j > 0 ? '\\mkern-6mu ' : '') + cell);
    }
    if (first) cells[0] = '0';
    const d = _val(row[3]);
    cells.push('\\mkern-6mu =');
    cells.push((d < 0 ? '-' : '') + _abs(row[3], lang));
    return cells.join(' & ');
  });
  return '\\left\\{\\begin{array}{rrrcr} ' + body.join(' \\\\ ') + ' \\end{array}\\right.';
};
const sv = (rows: Cell[][]): string => '$$' + sysTex(rows, 'vi') + '$$';
const se = (rows: Cell[][]): string => '$$' + sysTex(rows, 'en') + '$$';
const svr = (lines: string[]): string => '$$\\left\\{\\begin{array}{l} ' + lines.join(' \\\\ ') + ' \\end{array}\\right.$$';
// Dãy phím máy tính: K('MODE','5','2','(-)','2','=') → các phím trong khung
const K = (...ks: string[]): string =>
  ks.map((k) => '$\\boxed{' + (k === 'MODE' ? '\\text{MODE}' : k) + '}$').join(' ');

// ---------------------------------------------------------------------
// 0. THÔNG TIN BÀI HỌC
// ---------------------------------------------------------------------
export const LESSON_META = {
  id: 'toan10-cd1-bai1-he-phuong-trinh-bac-nhat-ba-an',
  title: T('Bài 1: Hệ phương trình bậc nhất ba ẩn', 'Lesson 1: Systems of Linear Equations in Three Unknowns'),
  chapter: T('Chuyên đề 1. Hệ phương trình bậc nhất ba ẩn', 'Topic 1. Systems of Linear Equations in Three Unknowns'),
  book: T(
    'Toán 10 – Chuyên đề học tập – Kết nối tri thức với cuộc sống · Trang 5–14',
    'Grade 10 Mathematics – Study Topics – Knowledge Connects with Life · Pages 5–14'
  ),
  pageRange: [5, 14] as [number, number],
  terms: [
    T('Hệ phương trình bậc nhất ba ẩn', 'System of linear equations in three unknowns'),
    T('Nghiệm của hệ phương trình bậc nhất ba ẩn', 'Solution of a system of linear equations in three unknowns'),
    T('Phương pháp Gauss', 'Gaussian elimination'),
  ],
  skills: [
    T('Nhận biết hệ phương trình bậc nhất ba ẩn.', 'Recognize a system of linear equations in three unknowns.'),
    T('Giải hệ phương trình bậc nhất ba ẩn bằng phương pháp Gauss.', 'Solve a system of linear equations in three unknowns by Gaussian elimination.'),
    T('Tìm nghiệm của hệ phương trình bậc nhất ba ẩn bằng máy tính cầm tay.', 'Find the solution of a system of linear equations in three unknowns with a handheld calculator.'),
  ],
  openingQuestion: T(
    r`Ông An đầu tư $240$ triệu đồng vào ba quỹ khác nhau: một phần trong quỹ thị trường tiền tệ (là một loại quỹ đầu tư thị trường, tập trung vào các sản phẩm tài chính ngắn hạn như tín phiếu kho bạc, trái phiếu ngắn hạn, chứng chỉ tiền gửi,...) với tiền lãi nhận được là $3\%$ một năm, một phần trong trái phiếu chính phủ với tiền lãi nhận được là $4\%$ một năm và phần còn lại trong một ngân hàng với tiền lãi nhận được là $7\%$ một năm. Số tiền ông An đầu tư vào ngân hàng nhiều hơn vào trái phiếu chính phủ là $80$ triệu đồng và tổng số tiền lãi thu được sau năm đầu tiên ở cả ba quỹ là $13{,}4$ triệu đồng. Hỏi ông An đã đầu tư bao nhiêu tiền vào mỗi loại quỹ?`,
    r`Mr. An invests $240$ million VND in three different funds: part in a money market fund (a kind of market investment fund focused on short-term financial products such as treasury bills, short-term bonds and certificates of deposit) earning $3\%$ per year, part in government bonds earning $4\%$ per year, and the rest in a bank earning $7\%$ per year. The amount he puts in the bank is $80$ million VND more than the amount in government bonds, and the total interest earned after the first year from all three funds is $13.4$ million VND. How much did Mr. An invest in each fund?`
  ),
};

// ---------------------------------------------------------------------
// 1. CHUỖI GIAO DIỆN (không cần AI dịch)
// ---------------------------------------------------------------------
export const UI_STRINGS: Record<string, Bi> = {
  appTitle: T('Trợ lý học Toán 10 – Hệ phương trình bậc nhất ba ẩn', 'Grade 10 Math Assistant – Systems of Linear Equations in Three Unknowns'),
  tab1: T('Lý thuyết', 'Theory'),
  tab2: T('Phòng thí nghiệm', 'Solver Lab'),
  tab3: T('SGK tương tác', 'Interactive Textbook'),
  tab4: T('Luyện tập', 'Practice'),
  tab5: T('Gia sư AI', 'AI Tutor'),
  formulaSheet: T('Công thức cần nhớ', 'Key Formulas'),
  glossary: T('Bảng tra từ vựng', 'Glossary'),
  hint: T('Gợi ý từng bước', 'Step-by-step hint'),
  nextHint: T('Gợi ý tiếp', 'Next hint'),
  solution: T('Lời giải chi tiết', 'Full solution'),
  listenProblem: T('Nghe đề', 'Listen to problem'),
  listenSolution: T('Nghe lời giải', 'Listen to solution'),
  stop: T('Dừng', 'Stop'),
  readToCheck: T('Đọc để kiểm tra', 'Read to check'),
  listen: T('Nghe', 'Listen'),
  submit: T('Chấm điểm', 'Check answers'),
  retry: T('Làm lại', 'Try again'),
  correct: T('Chính xác!', 'Correct!'),
  wrong: T('Chưa đúng', 'Not quite'),
  true_: T('Đúng', 'True'),
  false_: T('Sai', 'False'),
  yourAnswer: T('Nhập đáp số', 'Type your answer'),
  pitfall: T('Mẹo tránh bẫy', 'Watch out'),
  simple: T('Hiểu nhanh', 'Quick idea'),
  page: T('Trang', 'Page'),
  level_basic: T('Cơ bản', 'Basic'),
  level_standard: T('Chuẩn', 'Standard'),
  level_advanced: T('Nâng cao', 'Advanced'),
  lv_nb: T('Nhận biết', 'Recall'),
  lv_th: T('Thông hiểu', 'Comprehension'),
  lv_vd: T('Vận dụng', 'Application'),
  part1: T('Phần I. Trắc nghiệm nhiều lựa chọn', 'Part I. Multiple choice'),
  part2: T('Phần II. Trắc nghiệm Đúng/Sai', 'Part II. True/False'),
  part3: T('Phần III. Trả lời ngắn', 'Part III. Short answer'),
  // Nhãn các dòng trong thẻ từ vựng (Glossary dạng danh sách, không kẻ bảng)
  g_term: T('Từ tiếng Anh', 'English term'),
  g_ipa: T('Phiên âm IPA', 'IPA'),
  g_read: T('Cách đọc (bồi)', 'Sounds like (Vietnamese)'),
  g_vi: T('Nghĩa tiếng Việt', 'Vietnamese meaning'),
  g_listen: T('Nghe', 'Listen'),
  g_check: T('Đọc để kiểm tra', 'Read to check'),
  g_example: T('Ví dụ', 'Example'),
  speechUnsupported: T(
    'Trình duyệt này không hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome hoặc Edge để dùng nút “Đọc để kiểm tra”.',
    'This browser does not support speech recognition. Please use Chrome or Edge for the “Read to check” button.'
  ),
};

// ---------------------------------------------------------------------
// CÁC HỆ DÙNG LẠI NHIỀU NƠI (hàng = [a, b, c, d])
// ---------------------------------------------------------------------
const HD1: Cell[][] = [[1, 1, 1, 2], [1, 2, 3, 1], [2, 1, 3, -1]];
const HD2: Cell[][] = [[1, 1, -2, 3], [0, 1, 1, 7], [0, 0, 2, 4]];
const HD3: Cell[][] = [[1, 1, -2, 3], [-1, 1, 6, 13], [2, 1, -9, -5]];
const VD3: Cell[][] = [[1, 1, 1, 2], [7, 3, 1, 4], [-5, 7, -2, 5]];
const VD4: Cell[][] = [[2, 1, -1, 5], [1, 1, 1, 3], [5, 4, 2, 10]];
const VD5: Cell[][] = [[5, 1, -4, 2], [1, -1, -1, -1], [3, 3, -2, 4]];
const VD6: Cell[][] = [[1, 1, 1, 240], [0, -1, 1, 80], ['0,03', '0,04', '0,07', '13,4']];
const HD4: Cell[][] = [[-2, -3, 1, 5], [2, 1, 2, -3], [-1, 2, -3, 2]];

// ---------------------------------------------------------------------
// 2. LÝ THUYẾT (Tab 1) – 4 mục, có canvas tương tác
//    canvas: 'check' | 'gauss' | 'calc' | 'model'  (xem prompt)
// ---------------------------------------------------------------------
export const THEORY_SECTIONS = [
  {
    id: 'muc-1',
    pages: '6–7',
    canvas: 'check',
    title: T('1. Khái niệm hệ phương trình bậc nhất ba ẩn', '1. The concept of a system of linear equations in three unknowns'),
    theory: [
      T(
        r`Phương trình bậc nhất ba ẩn có dạng tổng quát là $ax + by + cz = d$, trong đó $x, y, z$ là ba ẩn; $a, b, c, d$ là các hệ số và $a, b, c$ không đồng thời bằng $0$.`,
        r`A linear equation in three unknowns has the general form $ax + by + cz = d$, where $x, y, z$ are the three unknowns; $a, b, c, d$ are coefficients and $a, b, c$ are not all equal to $0$.`
      ),
      T(
        r`Mỗi bộ ba số $(x_0; y_0; z_0)$ thoả mãn $ax_0 + by_0 + cz_0 = d$ gọi là một nghiệm của phương trình bậc nhất ba ẩn đã cho.`,
        r`Each triple of numbers $(x_0; y_0; z_0)$ satisfying $ax_0 + by_0 + cz_0 = d$ is called a solution of the given linear equation in three unknowns.`
      ),
      T(
        r`Hệ phương trình bậc nhất ba ẩn là hệ gồm một số phương trình bậc nhất ba ẩn. Mỗi nghiệm chung của các phương trình đó được gọi là một nghiệm của hệ phương trình đã cho.`,
        r`A system of linear equations in three unknowns consists of several linear equations in three unknowns. Each common solution of these equations is called a solution of the given system.`
      ),
      T(
        r`Nói riêng, hệ ba phương trình bậc nhất ba ẩn có dạng tổng quát là
${svr(['a_1x + b_1y + c_1z = d_1', 'a_2x + b_2y + c_2z = d_2', 'a_3x + b_3y + c_3z = d_3'])}
trong đó $x, y, z$ là ba ẩn; các chữ còn lại là các hệ số. Ở đây, trong mỗi phương trình, ít nhất một trong các hệ số $a_i, b_i, c_i$ ($i = 1, 2, 3$) phải khác $0$.`,
        r`In particular, a system of three linear equations in three unknowns has the general form
${svr(['a_1x + b_1y + c_1z = d_1', 'a_2x + b_2y + c_2z = d_2', 'a_3x + b_3y + c_3z = d_3'])}
where $x, y, z$ are the three unknowns and the other letters are coefficients. In each equation at least one of the coefficients $a_i, b_i, c_i$ ($i = 1, 2, 3$) must be nonzero.`
      ),
      T(
        r`Chú ý: Trong sách này ta chỉ xét các hệ phương trình có số phương trình bằng đúng số ẩn, nên từ nay về sau ta sẽ gọi tắt là hệ phương trình bậc nhất ba ẩn (hay hệ bậc nhất ba ẩn) thay cho hệ ba phương trình bậc nhất ba ẩn.`,
        r`Note: In this book we only consider systems whose number of equations equals the number of unknowns, so from now on we simply say a system of linear equations in three unknowns (or a linear system in three unknowns) instead of a system of three linear equations in three unknowns.`
      ),
      T(
        r`Cách kiểm tra một bộ ba có là nghiệm của hệ (rút ra từ Ví dụ 1): thay $x, y, z$ vào TỪNG phương trình. Nếu cả ba đẳng thức đều đúng thì bộ ba là nghiệm; chỉ cần một đẳng thức sai thì không phải nghiệm.`,
        r`How to test whether a triple is a solution of a system (from Example 1): substitute $x, y, z$ into EACH equation. If all three equalities are true, the triple is a solution; if even one is false, it is not.`
      ),
    ],
    simple: T(
      r`Phương trình bậc nhất ba ẩn: các ẩn $x, y, z$ chỉ xuất hiện ở bậc $1$ (không có $x^2$, $xy$, $\dfrac{1}{x}$, ...). Nghiệm của hệ là bộ ba số $(x; y; z)$ “khớp” với cả ba phương trình cùng lúc.`,
      r`In a linear equation in three unknowns, $x, y, z$ appear only to the first power (no $x^2$, $xy$, $\dfrac{1}{x}$, ...). A solution of the system is a triple $(x; y; z)$ that “fits” all three equations at once.`
    ),
    pitfall: T(
      r`Một số hạng như $z^2$, $xy$, $\sqrt{x}$, $\dfrac{1}{x}$ làm phương trình không còn bậc nhất (ví dụ $-x + 2y + 4z^2 = -1$ KHÔNG phải phương trình bậc nhất ba ẩn).
Nghiệm là một BỘ BA có thứ tự $(x; y; z)$: $(1; 3; -2)$ khác $(3; 1; -2)$.
Phải thay vào CẢ BA phương trình; thoả mãn hai phương trình mà sai một phương trình thì vẫn không phải nghiệm.
Một hệ số có thể bằng $0$ (ẩn không xuất hiện), miễn là $a, b, c$ không đồng thời bằng $0$.`,
      r`A term such as $z^2$, $xy$, $\sqrt{x}$, $\dfrac{1}{x}$ makes an equation non-linear (for example $-x + 2y + 4z^2 = -1$ is NOT a linear equation in three unknowns).
A solution is an ORDERED triple $(x; y; z)$: $(1; 3; -2)$ is different from $(3; 1; -2)$.
You must substitute into ALL THREE equations; satisfying two equations but failing the third is still not a solution.
A coefficient may be $0$ (the unknown does not appear), as long as $a, b, c$ are not all $0$ at the same time.`
    ),
  },
  {
    id: 'muc-2',
    pages: '7–11',
    canvas: 'gauss',
    title: T('2. Giải hệ phương trình bậc nhất ba ẩn bằng phương pháp Gauss', '2. Solving a linear system in three unknowns by Gaussian elimination'),
    theory: [
      T(
        r`Hệ dạng tam giác (HĐ2, Ví dụ 2): ví dụ
${sv(HD2)}
Để giải hệ dạng tam giác, trước hết ta giải từ phương trình chứa một ẩn, sau đó thay giá trị tìm được của ẩn này vào phương trình chứa hai ẩn để tìm giá trị của ẩn thứ hai, cuối cùng thay các giá trị tìm được vào phương trình còn lại để tìm giá trị của ẩn thứ ba. Ở ví dụ trên: $2z = 4 \Rightarrow z = 2$; $y + 2 = 7 \Rightarrow y = 5$; $x + 5 - 4 = 3 \Rightarrow x = 2$.`,
        r`Triangular systems (Activity 2, Example 2): for example
${se(HD2)}
To solve a triangular system, first solve the equation with one unknown, then substitute the value found into the equation with two unknowns to get the second unknown, and finally substitute both values into the remaining equation to get the third. In the example: $2z = 4 \Rightarrow z = 2$; $y + 2 = 7 \Rightarrow y = 5$; $x + 5 - 4 = 3 \Rightarrow x = 2$.`
      ),
      T(
        r`Phương pháp Gauss (HĐ3, trang 8): Để giải một hệ phương trình bậc nhất ba ẩn, ta đưa hệ đó về một hệ đơn giản hơn (thường có dạng tam giác), bằng cách sử dụng các phép biến đổi sau đây:
– Nhân hai vế của một phương trình của hệ với một số khác $0$;
– Đổi vị trí hai phương trình của hệ;
– Cộng mỗi vế của một phương trình (sau khi đã nhân với một số khác $0$) với vế tương ứng của phương trình khác để được phương trình mới có số ẩn ít hơn.
Từ đó có thể giải hệ đã cho. Phương pháp này được gọi là phương pháp Gauss.`,
        r`Gaussian elimination (Activity 3, page 8): To solve a linear system in three unknowns, we reduce it to a simpler system (usually triangular) using the following transformations:
– Multiply both sides of an equation of the system by a nonzero number;
– Swap two equations of the system;
– Add each side of an equation (after multiplying by a nonzero number) to the corresponding side of another equation to obtain a new equation with fewer unknowns.
Then the given system can be solved. This method is called Gaussian elimination.`
      ),
      T(
        r`Quy trình thực hành (rút ra từ Ví dụ 3, 4, 5): (1) Chọn làm phương trình thứ nhất một phương trình có hệ số của $x$ bằng $1$ hoặc $-1$ (đổi chỗ nếu cần) để tránh phân số; (2) khử $x$ ở phương trình thứ hai và thứ ba; (3) khử $y$ ở phương trình thứ ba để được hệ dạng tam giác (hoặc hình thang); (4) giải ngược từ dưới lên: $z$, rồi $y$, rồi $x$.`,
        r`Practical procedure (from Examples 3, 4, 5): (1) Choose as the first equation one whose coefficient of $x$ is $1$ or $-1$ (swap if necessary) to avoid fractions; (2) eliminate $x$ from the second and third equations; (3) eliminate $y$ from the third equation to reach a triangular (or trapezoidal) system; (4) solve backwards from the bottom: $z$, then $y$, then $x$.`
      ),
      T(
        r`Nhận xét: Hệ phương trình bậc nhất ba ẩn có thể có nghiệm duy nhất, vô nghiệm hoặc có vô số nghiệm. Cách nhận biết sau khi biến đổi:
| Kết quả sau khi biến đổi | Kết luận |
| Hệ dạng tam giác, mỗi bước tìm được một giá trị của ẩn | Hệ có nghiệm duy nhất (Ví dụ 3) |
| Xuất hiện đẳng thức vô lí, ví dụ $-1 = -5$ | Hệ vô nghiệm (Ví dụ 4) |
| Có hai phương trình giống nhau, hệ còn dạng hình thang | Hệ có vô số nghiệm (Ví dụ 5) |`,
        r`Remark: A linear system in three unknowns can have a unique solution, no solution, or infinitely many solutions. How to tell after transforming:
| Result after transforming | Conclusion |
| Triangular system, each step gives the value of an unknown | The system has a unique solution (Example 3) |
| An absurd equality appears, for example $-1 = -5$ | The system has no solution (Example 4) |
| Two equations are identical, leaving a trapezoidal system | The system has infinitely many solutions (Example 5) |`
      ),
      T(
        r`Khi hệ có vô số nghiệm, cho một ẩn nhận giá trị tuỳ ý (ẩn tự do) rồi biểu diễn các ẩn còn lại theo ẩn đó. Ở Ví dụ 5: $z = 7 - 6y$, $x = -5y + 6$ nên tập nghiệm là $S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}$.`,
        r`When a system has infinitely many solutions, let one unknown take any value (a free unknown) and express the others in terms of it. In Example 5: $z = 7 - 6y$, $x = -5y + 6$, so the solution set is $S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}$.`
      ),
    ],
    simple: T(
      r`Gauss giống như “dọn” ẩn từng bước: dùng phương trình đầu khử $x$ ở hai phương trình dưới, rồi khử $y$ ở phương trình cuối, chỉ còn $z$. Có $z$ thì đi ngược lên tìm $y$, rồi tìm $x$.`,
      r`Gaussian elimination “cleans up” unknowns step by step: use the first equation to remove $x$ from the two lower equations, then remove $y$ from the last one, leaving only $z$. Once you have $z$, go back up to find $y$, then $x$.`
    ),
    pitfall: T(
      r`Khi nhân một phương trình với một số, phải nhân CẢ HAI VẾ (cả vế phải!). Ví dụ $(-7) \cdot (x + y + z = 2)$ cho $-7x - 7y - 7z = -14$.
Không được nhân một phương trình với số $0$.
Thấy hai phương trình giống hệt nhau (hoặc $0 = 0$) thì KHÔNG kết luận vô nghiệm: hệ còn lại ít phương trình hơn nên có vô số nghiệm. Chỉ khi xuất hiện đẳng thức vô lí như $0 = 4$ hay $-1 = -5$ mới kết luận vô nghiệm.
Khi vô số nghiệm phải viết tập nghiệm có tham số, không chỉ ghi “vô số nghiệm”.
Nhớ thử lại nghiệm vào cả ba phương trình ban đầu.`,
      r`When you multiply an equation by a number, multiply BOTH SIDES (including the right-hand side!). For example $(-7) \cdot (x + y + z = 2)$ gives $-7x - 7y - 7z = -14$.
Never multiply an equation by $0$.
If two equations become identical (or $0 = 0$), do NOT conclude there is no solution: fewer equations remain, so there are infinitely many solutions. Only an absurd equality such as $0 = 4$ or $-1 = -5$ means no solution.
When there are infinitely many solutions, write the solution set with a parameter, not just “infinitely many”.
Always check the solution in all three original equations.`
    ),
  },
  {
    id: 'muc-3',
    pages: '12–13',
    canvas: 'calc',
    title: T('3. Tìm nghiệm bằng máy tính cầm tay', '3. Finding solutions with a handheld calculator'),
    theory: [
      T(
        r`Ta có thể dùng máy tính cầm tay để giải hệ phương trình bậc nhất ba ẩn. Sau khi mở máy, ta lần lượt thực hiện các thao tác sau:
+ Vào chương trình giải phương trình, ấn ${K('MODE', '5')}. Màn hình hiển thị bốn lựa chọn: 1: $a_nX + b_nY = c_n$; 2: $a_nX + b_nY + c_nZ = d_n$; 3: $aX^2 + bX + c = 0$; 4: $aX^3 + bX^2 + cX + d = 0$.
+ Chọn hệ phương trình bậc nhất ba ẩn, ấn ${K('2')}. Màn hình hiển thị bảng nhập các hệ số.
+ Nhập các hệ số để giải hệ phương trình: mỗi phương trình nhập lần lượt $a, b, c, d$, mỗi số kết thúc bằng phím ${K('=')}.`,
        r`We can use a handheld calculator to solve a linear system in three unknowns. After turning it on, we do the following:
+ Enter the equation-solving program: press ${K('MODE', '5')}. The screen shows four options: 1: $a_nX + b_nY = c_n$; 2: $a_nX + b_nY + c_nZ = d_n$; 3: $aX^2 + bX + c = 0$; 4: $aX^3 + bX^2 + cX + d = 0$.
+ Choose the linear system in three unknowns: press ${K('2')}. The screen shows a table for the coefficients.
+ Enter the coefficients: for each equation type $a, b, c, d$ in turn, ending every number with the key ${K('=')}.`
      ),
      T(
        r`HĐ4: Tìm nghiệm của hệ
${sv(HD4)}
Ta ấn liên tiếp: ${K('MODE', '5', '2', '(-)', '2', '=', '(-)', '3', '=', '1', '=', '5', '=', '2', '=', '1', '=', '2', '=', '(-)', '3', '=', '(-)', '1', '=', '2', '=', '(-)', '3', '=', '2', '=', '=')}
Màn hình hiện $X = -4$. Ấn ${K('=')} thấy $Y = \dfrac{11}{7}$; ấn ${K('=')} thấy $Z = \dfrac{12}{7}$. Vậy $(x; y; z) = \left(-4; \dfrac{11}{7}; \dfrac{12}{7}\right)$.`,
        r`Activity 4: Find the solution of the system
${se(HD4)}
Press in turn: ${K('MODE', '5', '2', '(-)', '2', '=', '(-)', '3', '=', '1', '=', '5', '=', '2', '=', '1', '=', '2', '=', '(-)', '3', '=', '(-)', '1', '=', '2', '=', '(-)', '3', '=', '2', '=', '=')}
The screen shows $X = -4$. Press ${K('=')} to see $Y = \dfrac{11}{7}$; press ${K('=')} again to see $Z = \dfrac{12}{7}$. So $(x; y; z) = \left(-4; \dfrac{11}{7}; \dfrac{12}{7}\right)$.`
      ),
      T(
        r`Ví dụ 7: Nếu màn hình hiện dòng chữ “No-Solution” thì hệ vô nghiệm; nếu hiện “Infinite Sol” thì hệ có vô số nghiệm.`,
        r`Example 7: If the screen shows “No-Solution” the system has no solution; if it shows “Infinite Sol” the system has infinitely many solutions.`
      ),
    ],
    simple: T(
      r`Máy tính chỉ cần các hệ số: nhập đúng $a, b, c, d$ của từng phương trình (nhớ dấu trừ bằng phím $(-)$) rồi đọc $X, Y, Z$ trên màn hình.`,
      r`The calculator only needs the coefficients: enter $a, b, c, d$ of each equation correctly (negative numbers with the $(-)$ key) and read $X, Y, Z$ on the screen.`
    ),
    pitfall: T(
      r`Thứ tự phím có thể khác nhau giữa các dòng máy; trong bài thi cần trình bày theo phương pháp Gauss, máy chỉ để kiểm tra kết quả.
Dùng phím $(-)$ cho số âm, không dùng phím trừ.
Ẩn không xuất hiện thì nhập hệ số $0$ (ví dụ $5x + 2y = 1$ nhập $5, 2, 0, 1$).
Mỗi số nhập xong phải ấn ${K('=')}; ấn ${K('=')} thêm lần nữa để máy bắt đầu hiện nghiệm.`,
      r`Key orders may differ between calculator models; in exams, show the Gaussian elimination work and use the calculator only to check.
Use the $(-)$ key for negative numbers, not the subtraction key.
If an unknown does not appear, enter the coefficient $0$ (for example $5x + 2y = 1$ is entered as $5, 2, 0, 1$).
Press ${K('=')} after every number; press ${K('=')} once more so the calculator starts displaying the solution.`
    ),
  },
  {
    id: 'muc-4',
    pages: '5; 11; 13–14',
    canvas: 'model',
    title: T('4. Ứng dụng: lập hệ phương trình từ bài toán thực tế', '4. Applications: setting up a system from a real-life problem'),
    theory: [
      T(
        r`Bốn bước giải bài toán bằng cách lập hệ (Ví dụ 6, Vận dụng 1, 2): (1) Đặt ba ẩn $x, y, z$, ghi rõ đơn vị và điều kiện; (2) dịch MỖI câu có số liệu của đề thành một phương trình; (3) giải hệ bằng phương pháp Gauss (hoặc máy tính cầm tay); (4) đối chiếu điều kiện, thử lại vào đề bài và kết luận bằng lời.`,
        r`Four steps for solving a problem by setting up a system (Example 6, Applications 1 and 2): (1) Introduce three unknowns $x, y, z$, stating units and conditions; (2) translate EACH sentence with data into one equation; (3) solve the system by Gaussian elimination (or with the calculator); (4) check the conditions, test against the original problem and conclude in words.`
      ),
      T(
        r`Cách dịch hay gặp: “$A$ nhiều hơn $B$ là $m$” $\Rightarrow A = B + m$ hay $A - B = m$; “$A$ ít hơn một nửa $B$ là $5$” $\Rightarrow A = \dfrac{B}{2} - 5$; tiền lãi của khoản $x$ với lãi suất $3\%$ một năm là $0{,}03x$.`,
        r`Common translations: “$A$ is $m$ more than $B$” $\Rightarrow A = B + m$, i.e. $A - B = m$; “$A$ is $5$ less than half of $B$” $\Rightarrow A = \dfrac{B}{2} - 5$; the interest on an amount $x$ at $3\%$ per year is $0.03x$.`
      ),
      T(
        r`Ví dụ 6 (tình huống mở đầu): gọi $x, y, z$ (triệu đồng) là số tiền đầu tư vào quỹ thị trường tiền tệ, trái phiếu chính phủ và ngân hàng thì ta được hệ
${sv(VD6)}
Giải bằng phương pháp Gauss được $(x; y; z) = (40; 60; 140)$.`,
        r`Example 6 (the opening situation): let $x, y, z$ (million VND) be the amounts invested in the money market fund, government bonds and the bank; we get the system
${se(VD6)}
Gaussian elimination gives $(x; y; z) = (40; 60; 140)$.`
      ),
    ],
    simple: T(
      r`Mỗi câu có số liệu trong đề cho đúng một phương trình. Có ba ẩn thì cần ba phương trình “khác nhau”; lập xong hệ là quay về việc giải hệ bằng Gauss.`,
      r`Each sentence with data in the problem gives exactly one equation. With three unknowns you need three “different” equations; once the system is written, it is just Gaussian elimination.`
    ),
    pitfall: T(
      r`Thống nhất đơn vị (triệu đồng hay nghìn đồng, phần trăm hay số thập phân: $3\% = 0{,}03$).
Dịch đúng chiều “nhiều hơn / ít hơn”: “ngân hàng nhiều hơn trái phiếu $80$” là $z = y + 80$, không phải $y = z + 80$.
Thử nghiệm vào ĐỀ BÀI gốc, không chỉ thử vào hệ đã lập.
Kiểm tra điều kiện thực tế (số tiền, số lượng, tỉ lệ phải dương).`,
      r`Keep units consistent (million or thousand VND; percent or decimal: $3\% = 0.03$).
Translate “more than / less than” in the right direction: “the bank is $80$ more than bonds” is $z = y + 80$, not $y = z + 80$.
Test the result in the ORIGINAL problem, not only in the system you wrote.
Check real-life conditions (amounts, quantities and percentages must be positive).`
    ),
  },
];

// ---------------------------------------------------------------------
// 3. BẢNG CÔNG THỨC CẦN NHỚ (Drawer + bản rút gọn ở Tab 1)
// ---------------------------------------------------------------------
export const FORMULA_SHEET = [
  {
    group: T('Phương trình bậc nhất ba ẩn', 'Linear equation in three unknowns'),
    rows: [
      {
        name: T('Dạng tổng quát', 'General form'),
        tex: T(r`ax + by + cz = d`, r`ax + by + cz = d`),
        note: T(r`$a, b, c$ không đồng thời bằng $0$.`, r`$a, b, c$ are not all $0$.`),
      },
      {
        name: T('Nghiệm', 'Solution'),
        tex: T(r`ax_0 + by_0 + cz_0 = d`, r`ax_0 + by_0 + cz_0 = d`),
        note: T(r`Bộ ba $(x_0; y_0; z_0)$ là một nghiệm.`, r`The triple $(x_0; y_0; z_0)$ is a solution.`),
      },
    ],
  },
  {
    group: T('Hệ phương trình bậc nhất ba ẩn', 'System of linear equations in three unknowns'),
    rows: [
      {
        name: T('Dạng tổng quát', 'General form'),
        tex: T(
          r`\left\{\begin{array}{l} a_1x + b_1y + c_1z = d_1 \\ a_2x + b_2y + c_2z = d_2 \\ a_3x + b_3y + c_3z = d_3 \end{array}\right.`,
          r`\left\{\begin{array}{l} a_1x + b_1y + c_1z = d_1 \\ a_2x + b_2y + c_2z = d_2 \\ a_3x + b_3y + c_3z = d_3 \end{array}\right.`
        ),
        note: T(r`Trong mỗi phương trình ít nhất một hệ số của ẩn khác $0$.`, r`In each equation at least one coefficient of the unknowns is nonzero.`),
      },
      {
        name: T('Nghiệm của hệ', 'Solution of the system'),
        tex: T(r`(x_0; y_0; z_0)`, r`(x_0; y_0; z_0)`),
        note: T(r`Thoả mãn CẢ ba phương trình.`, r`Satisfies ALL three equations.`),
      },
    ],
  },
  {
    group: T('Hệ dạng tam giác', 'Triangular system'),
    rows: [
      {
        name: T('Ví dụ', 'Example'),
        tex: T(sysTex(HD2, 'vi'), sysTex(HD2, 'en')),
        note: T(r`Giải ngược: $z \to y \to x$. Ở đây $(x; y; z) = (2; 5; 2)$.`, r`Back-substitute: $z \to y \to x$. Here $(x; y; z) = (2; 5; 2)$.`),
      },
    ],
  },
  {
    group: T('Ba phép biến đổi Gauss', 'Three Gaussian operations'),
    rows: [
      {
        name: T('Nhân một phương trình với số khác 0', 'Multiply an equation by a nonzero number'),
        tex: T(r`E_i \to k\,E_i \quad (k \ne 0)`, r`E_i \to k\,E_i \quad (k \ne 0)`),
        note: T(r`$E_i$ là phương trình thứ $i$; nhân cả hai vế.`, r`$E_i$ is the $i$-th equation; multiply both sides.`),
      },
      {
        name: T('Đổi chỗ hai phương trình', 'Swap two equations'),
        tex: T(r`E_i \leftrightarrow E_j`, r`E_i \leftrightarrow E_j`),
        note: T(r`Thường đưa phương trình có hệ số $\pm 1$ của $x$ lên đầu.`, r`Usually move an equation with coefficient $\pm 1$ of $x$ to the top.`),
      },
      {
        name: T('Cộng vế theo vế để khử ẩn', 'Add sides to eliminate an unknown'),
        tex: T(r`E_j \to E_j + k\,E_i`, r`E_j \to E_j + k\,E_i`),
        note: T(r`Chọn $k$ để một ẩn biến mất. Ví dụ $E_2 \to E_2 + (-7)E_1$.`, r`Choose $k$ so that one unknown disappears. For example $E_2 \to E_2 + (-7)E_1$.`),
      },
    ],
  },
  {
    group: T('Số nghiệm của hệ', 'Number of solutions'),
    rows: [
      {
        name: T('Nghiệm duy nhất', 'Unique solution'),
        tex: T(r`(x; y; z) = (x_0; y_0; z_0)`, r`(x; y; z) = (x_0; y_0; z_0)`),
        note: T(r`Đưa được về dạng tam giác. Ví dụ 3: $(0; 1; 1)$.`, r`Reduces to triangular form. Example 3: $(0; 1; 1)$.`),
      },
      {
        name: T('Vô nghiệm', 'No solution'),
        tex: T(r`0 = k \quad (k \ne 0)`, r`0 = k \quad (k \ne 0)`),
        note: T(r`Xuất hiện đẳng thức vô lí, ví dụ $-1 = -5$ (Ví dụ 4).`, r`An absurd equality appears, for example $-1 = -5$ (Example 4).`),
      },
      {
        name: T('Vô số nghiệm', 'Infinitely many solutions'),
        tex: T(r`S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}`, r`S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}`),
        note: T(r`Hệ dạng hình thang, có một ẩn tự do (Ví dụ 5).`, r`Trapezoidal system with one free unknown (Example 5).`),
      },
    ],
  },
  {
    group: T('Máy tính cầm tay', 'Handheld calculator'),
    rows: [
      {
        name: T('Vào chương trình hệ ba ẩn', 'Open the three-unknown program'),
        tex: T(K('MODE', '5', '2').replace(/\$/g, ''), K('MODE', '5', '2').replace(/\$/g, '')),
        note: T(r`Nhập $a, b, c, d$ từng phương trình, mỗi số kết thúc bằng ${K('=')}.`, r`Enter $a, b, c, d$ of each equation, ending every number with ${K('=')}.`),
      },
      {
        name: T('Đọc kết quả', 'Reading the result'),
        tex: T(r`X,\ Y,\ Z`, r`X,\ Y,\ Z`),
        note: T(r`Ấn ${K('=')} để xem lần lượt $X$, $Y$, $Z$.`, r`Press ${K('=')} to see $X$, $Y$, $Z$ in turn.`),
      },
      {
        name: T('Thông báo đặc biệt', 'Special messages'),
        tex: T(r`\text{No-Solution}\ /\ \text{Infinite Sol}`, r`\text{No-Solution}\ /\ \text{Infinite Sol}`),
        note: T(r`No-Solution: vô nghiệm · Infinite Sol: vô số nghiệm.`, r`No-Solution: no solution · Infinite Sol: infinitely many solutions.`),
      },
    ],
  },
  {
    group: T('Lập hệ từ bài toán thực tế', 'Setting up a system from a word problem'),
    rows: [
      {
        name: T('Nhiều hơn / ít hơn', 'More than / less than'),
        tex: T(r`A = B + m \iff A - B = m`, r`A = B + m \iff A - B = m`),
        note: T(r`“$A$ nhiều hơn $B$ là $m$”.`, r`“$A$ is $m$ more than $B$”.`),
      },
      {
        name: T('Lãi suất $p\\%$ một năm', 'Interest rate $p\\%$ per year'),
        tex: T(r`\dfrac{p}{100}\,x`, r`\dfrac{p}{100}\,x`),
        note: T(r`Tiền lãi của khoản $x$. Ví dụ $3\%$: $0{,}03x$.`, r`Interest on the amount $x$. For example $3\%$: $0.03x$.`),
      },
    ],
  },
];

// ---------------------------------------------------------------------
// 4. TỪ VỰNG (chỉ hiện khi bật English) – THẺ XẾP DỌC, KHÔNG KẺ BẢNG
//    IPA không dùng ký tự tổ hợp · viRead: cách đọc "bồi" · cat: nhóm lọc
//    cat: core = khái niệm · gauss = phương pháp Gauss · result = kết luận nghiệm · calc = máy tính · model = bài toán thực tế
// ---------------------------------------------------------------------
export type GlossaryEntry = {
  term: string; ipa: string; viRead: string; vi: string;
  cat: 'core' | 'gauss' | 'result' | 'calc' | 'model';
  example: string; exampleVi: string;
};
export const GLOSSARY: GlossaryEntry[] = [
  { term: 'linear equation', ipa: '/ˈlɪniər ɪˈkweɪʒən/', viRead: 'lì-ni-ơ i-quê-giần', vi: 'phương trình bậc nhất', cat: 'core', example: 'This is a linear equation in three unknowns.', exampleVi: 'Đây là một phương trình bậc nhất ba ẩn.' },
  { term: 'system of equations', ipa: '/ˈsɪstəm əv ɪˈkweɪʒənz/', viRead: 'xít-xờ-tầm ờv i-quê-giần-z', vi: 'hệ phương trình', cat: 'core', example: 'Solve the system of equations.', exampleVi: 'Hãy giải hệ phương trình.' },
  { term: 'equation', ipa: '/ɪˈkweɪʒən/', viRead: 'i-quê-giần', vi: 'phương trình', cat: 'core', example: 'The first equation has three unknowns.', exampleVi: 'Phương trình thứ nhất có ba ẩn.' },
  { term: 'unknown', ipa: '/ʌnˈnoʊn/', viRead: 'ần-nôn', vi: 'ẩn (số chưa biết)', cat: 'core', example: 'The unknowns are x, y and z.', exampleVi: 'Các ẩn là x, y và z.' },
  { term: 'variable', ipa: '/ˈvɛriəbəl/', viRead: 'vê-ri-ờ-bồ', vi: 'biến, ẩn', cat: 'core', example: 'Each variable appears to the first power.', exampleVi: 'Mỗi ẩn xuất hiện ở bậc nhất.' },
  { term: 'coefficient', ipa: '/ˌkoʊəˈfɪʃənt/', viRead: 'cô-ờ-phi-sần-t', vi: 'hệ số', cat: 'core', example: 'The coefficient of x is one.', exampleVi: 'Hệ số của x bằng 1.' },
  { term: 'constant term', ipa: '/ˈkɑnstənt tɜrm/', viRead: 'can-xờ-tần-t tơm', vi: 'số hạng tự do (vế phải)', cat: 'core', example: 'The constant term is on the right side.', exampleVi: 'Số hạng tự do nằm ở vế phải.' },
  { term: 'linear', ipa: '/ˈlɪniər/', viRead: 'lì-ni-ơ', vi: 'bậc nhất, tuyến tính', cat: 'core', example: 'A linear equation has no squared terms.', exampleVi: 'Phương trình bậc nhất không có số hạng bình phương.' },
  { term: 'degree', ipa: '/dɪˈɡri/', viRead: 'đi-gri', vi: 'bậc', cat: 'core', example: 'Each unknown has degree one.', exampleVi: 'Mỗi ẩn có bậc một.' },
  { term: 'solution', ipa: '/səˈluʃən/', viRead: 'xờ-lu-sần', vi: 'nghiệm', cat: 'core', example: 'Is this triple a solution of the system?', exampleVi: 'Bộ ba này có là nghiệm của hệ không?' },
  { term: 'ordered triple', ipa: '/ˈɔrdərd ˈtrɪpəl/', viRead: 'o-đờ-đ trí-pồ', vi: 'bộ ba số có thứ tự', cat: 'core', example: 'The solution is an ordered triple.', exampleVi: 'Nghiệm là một bộ ba số có thứ tự.' },
  { term: 'satisfy', ipa: '/ˈsætɪsfaɪ/', viRead: 'xát-tít-phai', vi: 'thoả mãn', cat: 'core', example: 'The triple satisfies all three equations.', exampleVi: 'Bộ ba thoả mãn cả ba phương trình.' },
  { term: 'substitute', ipa: '/ˈsʌbstɪtut/', viRead: 'xấp-xờ-tí-tut', vi: 'thay vào', cat: 'core', example: 'Substitute x equals one into the equation.', exampleVi: 'Thay x = 1 vào phương trình.' },
  { term: 'Gaussian elimination', ipa: '/ˈɡaʊsiən ɪˌlɪməˈneɪʃən/', viRead: 'gau-xi-ần i-lim-mi-nê-sần', vi: 'phương pháp Gauss (khử ẩn)', cat: 'gauss', example: 'We solve it by Gaussian elimination.', exampleVi: 'Ta giải bằng phương pháp Gauss.' },
  { term: 'eliminate', ipa: '/ɪˈlɪməneɪt/', viRead: 'i-lim-mi-nêt', vi: 'khử (ẩn)', cat: 'gauss', example: 'Eliminate x from the second equation.', exampleVi: 'Khử x ở phương trình thứ hai.' },
  { term: 'triangular system', ipa: '/traɪˈæŋɡjələr ˈsɪstəm/', viRead: 'trai-ăng-gu-lơ xít-xờ-tầm', vi: 'hệ dạng tam giác', cat: 'gauss', example: 'A triangular system is easy to solve.', exampleVi: 'Hệ dạng tam giác rất dễ giải.' },
  { term: 'trapezoidal system', ipa: '/ˌtræpəˈzɔɪdəl ˈsɪstəm/', viRead: 'tră-pờ-zoi-đồ xít-xờ-tầm', vi: 'hệ dạng hình thang', cat: 'gauss', example: 'We get a trapezoidal system with two equations.', exampleVi: 'Ta được hệ dạng hình thang có hai phương trình.' },
  { term: 'equivalent system', ipa: '/ɪˈkwɪvələnt ˈsɪstəm/', viRead: 'i-quí-vờ-lần-t xít-xờ-tầm', vi: 'hệ tương đương', cat: 'gauss', example: 'The new system is equivalent to the original one.', exampleVi: 'Hệ mới tương đương với hệ ban đầu.' },
  { term: 'multiply', ipa: '/ˈmʌltəplaɪ/', viRead: 'mấl-tờ-plai', vi: 'nhân', cat: 'gauss', example: 'Multiply both sides by negative seven.', exampleVi: 'Nhân hai vế với −7.' },
  { term: 'add', ipa: '/æd/', viRead: 'át', vi: 'cộng', cat: 'gauss', example: 'Add the two equations side by side.', exampleVi: 'Cộng hai phương trình theo từng vế.' },
  { term: 'swap', ipa: '/swɑp/', viRead: 'xoáp', vi: 'đổi chỗ', cat: 'gauss', example: 'Swap the first and the second equations.', exampleVi: 'Đổi chỗ phương trình thứ nhất và thứ hai.' },
  { term: 'nonzero number', ipa: '/ˌnɑnˈzɪroʊ ˈnʌmbər/', viRead: 'nan-zi-rô nâm-bơ', vi: 'số khác không', cat: 'gauss', example: 'Multiply by a nonzero number.', exampleVi: 'Nhân với một số khác 0.' },
  { term: 'both sides', ipa: '/boʊθ saɪdz/', viRead: 'bôth sai-đz', vi: 'hai vế', cat: 'gauss', example: 'Multiply both sides of the equation.', exampleVi: 'Nhân cả hai vế của phương trình.' },
  { term: 'corresponding', ipa: '/ˌkɔrəˈspɑndɪŋ/', viRead: 'co-rờ-xpan-đinh', vi: 'tương ứng', cat: 'gauss', example: 'Add the corresponding sides.', exampleVi: 'Cộng các vế tương ứng.' },
  { term: 'back-substitution', ipa: '/bæk ˌsʌbstɪˈtuʃən/', viRead: 'bék xấp-xờ-tí-tu-sần', vi: 'thế ngược (giải ngược)', cat: 'gauss', example: 'Use back-substitution to find y and x.', exampleVi: 'Dùng thế ngược để tìm y và x.' },
  { term: 'new equation', ipa: '/nu ɪˈkweɪʒən/', viRead: 'nu i-quê-giần', vi: 'phương trình mới', cat: 'gauss', example: 'The new equation has fewer unknowns.', exampleVi: 'Phương trình mới có ít ẩn hơn.' },
  { term: 'unique solution', ipa: '/juˈnik səˈluʃən/', viRead: 'diu-nịch xờ-lu-sần', vi: 'nghiệm duy nhất', cat: 'result', example: 'The system has a unique solution.', exampleVi: 'Hệ có nghiệm duy nhất.' },
  { term: 'no solution', ipa: '/noʊ səˈluʃən/', viRead: 'nô xờ-lu-sần', vi: 'vô nghiệm', cat: 'result', example: 'The system has no solution.', exampleVi: 'Hệ vô nghiệm.' },
  { term: 'infinitely many solutions', ipa: '/ˈɪnfɪnətli ˈmɛni səˈluʃənz/', viRead: 'in-phi-nịt-li mê-ni xờ-lu-sần-z', vi: 'vô số nghiệm', cat: 'result', example: 'The system has infinitely many solutions.', exampleVi: 'Hệ có vô số nghiệm.' },
  { term: 'contradiction', ipa: '/ˌkɑntrəˈdɪkʃən/', viRead: 'can-trờ-đích-sần', vi: 'điều vô lí, mâu thuẫn', cat: 'result', example: 'Minus one equals minus five is a contradiction.', exampleVi: '−1 = −5 là điều vô lí.' },
  { term: 'free variable', ipa: '/fri ˈvɛriəbəl/', viRead: 'phri vê-ri-ờ-bồ', vi: 'ẩn tự do', cat: 'result', example: 'Let y be a free variable.', exampleVi: 'Cho y là ẩn tự do.' },
  { term: 'parameter', ipa: '/pəˈræmətər/', viRead: 'pờ-rá-mi-tơ', vi: 'tham số', cat: 'result', example: 'Express x and z in terms of the parameter y.', exampleVi: 'Biểu diễn x và z theo tham số y.' },
  { term: 'solution set', ipa: '/səˈluʃən sɛt/', viRead: 'xờ-lu-sần xét', vi: 'tập nghiệm', cat: 'result', example: 'Write down the solution set.', exampleVi: 'Hãy viết tập nghiệm.' },
  { term: 'calculator', ipa: '/ˈkælkjəleɪtər/', viRead: 'khán-kiu-lê-tơ', vi: 'máy tính cầm tay', cat: 'calc', example: 'Use a calculator to check the answer.', exampleVi: 'Dùng máy tính cầm tay để kiểm tra đáp số.' },
  { term: 'press the key', ipa: '/prɛs ðə ki/', viRead: 'prét đờ ki', vi: 'ấn phím', cat: 'calc', example: 'Press the key equals after each number.', exampleVi: 'Ấn phím bằng sau mỗi số.' },
  { term: 'screen', ipa: '/skrin/', viRead: 'xờ-krin', vi: 'màn hình', cat: 'calc', example: 'The screen shows x equals negative four.', exampleVi: 'Màn hình hiện x = −4.' },
  { term: 'enter the coefficients', ipa: '/ˈɛntər ðə ˌkoʊəˈfɪʃənts/', viRead: 'en-tơ đờ cô-ờ-phi-sần-ts', vi: 'nhập các hệ số', cat: 'calc', example: 'Enter the coefficients of each equation.', exampleVi: 'Nhập các hệ số của từng phương trình.' },
  { term: 'check the answer', ipa: '/tʃɛk ðə ˈænsər/', viRead: 'chéc đờ ăn-xơ', vi: 'kiểm tra kết quả', cat: 'calc', example: 'Check the answer in all three equations.', exampleVi: 'Kiểm tra kết quả trong cả ba phương trình.' },
  { term: 'invest', ipa: '/ɪnˈvɛst/', viRead: 'in-vét-xt', vi: 'đầu tư', cat: 'model', example: 'Mr. An invests money in three funds.', exampleVi: 'Ông An đầu tư tiền vào ba quỹ.' },
  { term: 'interest rate', ipa: '/ˈɪntrəst reɪt/', viRead: 'in-trờ-xt rêt', vi: 'lãi suất', cat: 'model', example: 'The interest rate is seven percent per year.', exampleVi: 'Lãi suất là 7% một năm.' },
  { term: 'percent', ipa: '/pərˈsɛnt/', viRead: 'pơ-xen-t', vi: 'phần trăm', cat: 'model', example: 'Birds make up nineteen percent of the species.', exampleVi: 'Chim chiếm 19% số loài.' },
  { term: 'total', ipa: '/ˈtoʊtəl/', viRead: 'tô-tồ', vi: 'tổng', cat: 'model', example: 'The total amount is two hundred forty million.', exampleVi: 'Tổng số tiền là 240 triệu.' },
  { term: 'more than', ipa: '/mɔr ðæn/', viRead: 'mo đán', vi: 'nhiều hơn', cat: 'model', example: 'The bank gets eighty million more than the bonds.', exampleVi: 'Ngân hàng nhiều hơn trái phiếu 80 triệu.' },
  { term: 'less than', ipa: '/lɛs ðæn/', viRead: 'lét đán', vi: 'ít hơn', cat: 'model', example: 'Lan pays five thousand less than half of Ha.', exampleVi: 'Lan trả ít hơn một nửa của Hà là 5 nghìn.' },
  { term: 'half', ipa: '/hæf/', viRead: 'hảf', vi: 'một nửa', cat: 'model', example: 'Half of the total is for the bank.', exampleVi: 'Một nửa tổng số dành cho ngân hàng.' },
  { term: 'price', ipa: '/praɪs/', viRead: 'prai-x', vi: 'giá tiền', cat: 'model', example: 'Find the price of each item.', exampleVi: 'Tìm giá của mỗi món hàng.' },
  { term: 'salary', ipa: '/ˈsæləri/', viRead: 'xá-lờ-ri', vi: 'tiền lương', cat: 'model', example: 'The annual salary of the driver is lower.', exampleVi: 'Lương hằng năm của tài xế thấp hơn.' },
  { term: 'bond', ipa: '/bɑnd/', viRead: 'ban-đ', vi: 'trái phiếu', cat: 'model', example: 'He buys government bonds.', exampleVi: 'Ông ấy mua trái phiếu chính phủ.' },
  { term: 'bank', ipa: '/bæŋk/', viRead: 'béng-k', vi: 'ngân hàng', cat: 'model', example: 'The rest is kept in a bank.', exampleVi: 'Phần còn lại gửi trong ngân hàng.' },
  { term: 'million', ipa: '/ˈmɪljən/', viRead: 'mil-diần', vi: 'triệu', cat: 'model', example: 'He invests forty million dong.', exampleVi: 'Ông đầu tư 40 triệu đồng.' },
];

// ---------------------------------------------------------------------
// 4b. ĐỌC CÔNG THỨC BẰNG TIẾNG ANH (chỉ hiện khi bật English)
// ---------------------------------------------------------------------
export const FORMULA_READING = [
  { tex: r`ax + by + cz = d`, say: 'a x plus b y plus c z equals d', vi: 'ax cộng by cộng cz bằng d' },
  { tex: r`(x_0; y_0; z_0)`, say: 'the ordered triple x sub zero, y sub zero, z sub zero', vi: 'bộ ba (x0; y0; z0)' },
  { tex: r`a_1x + b_1y + c_1z = d_1`, say: 'a sub one x plus b sub one y plus c sub one z equals d sub one', vi: 'a1x cộng b1y cộng c1z bằng d1' },
  { tex: r`x + y + z = 240`, say: 'x plus y plus z equals two hundred forty', vi: 'x cộng y cộng z bằng 240' },
  { tex: r`-y + z = 80`, say: 'negative y plus z equals eighty', vi: '−y cộng z bằng 80' },
  { tex: r`0.03x + 0.04y + 0.07z = 13.4`, say: 'zero point zero three x plus zero point zero four y plus zero point zero seven z equals thirteen point four', vi: '0,03x cộng 0,04y cộng 0,07z bằng 13,4' },
  { tex: r`(x; y; z) = (0; 1; 1)`, say: 'the ordered triple x, y, z equals zero, one, one', vi: '(x; y; z) = (0; 1; 1)' },
  { tex: r`\left(-4; \dfrac{11}{7}; \dfrac{12}{7}\right)`, say: 'the triple negative four, eleven sevenths, twelve sevenths', vi: 'bộ ba (−4; 11/7; 12/7)' },
  { tex: r`S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}`, say: 'S is the set of all triples negative five y plus six, y, seven minus six y, where y is a real number', vi: 'S là tập các bộ ba (−5y + 6; y; 7 − 6y) với y thuộc ℝ' },
  { tex: r`-1 = -5`, say: 'negative one equals negative five, which is a contradiction', vi: '−1 = −5 là điều vô lí' },
];

// ---------------------------------------------------------------------
// 4c. CÁC BÀI TOÁN THỰC TẾ LẬP HỆ TỪNG BƯỚC (dùng cho canvas 'model' ở Tab 1 mục 4)
//     Mỗi bước: say = câu trong đề · tex = phương trình tương ứng (công thức, không có $)
// ---------------------------------------------------------------------
export const MODEL_STEPS = [
  {
    id: 'vd6',
    title: T('Đầu tư ba quỹ (Ví dụ 6)', 'Investing in three funds (Example 6)'),
    unknowns: T(
      r`$x, y, z$ (triệu đồng): số tiền vào quỹ thị trường tiền tệ, trái phiếu chính phủ, ngân hàng.`,
      r`$x, y, z$ (million VND): amounts in the money market fund, government bonds, the bank.`
    ),
    steps: [
      { say: T('Ông An đầu tư 240 triệu đồng vào ba quỹ.', 'Mr. An invests 240 million VND in three funds.'), tex: T(r`x + y + z = 240`, r`x + y + z = 240`) },
      { say: T('Số tiền vào ngân hàng nhiều hơn vào trái phiếu chính phủ là 80 triệu đồng.', 'The amount in the bank is 80 million VND more than in government bonds.'), tex: T(r`z = y + 80 \iff -y + z = 80`, r`z = y + 80 \iff -y + z = 80`) },
      { say: T('Lãi 3%, 4%, 7% một năm; tổng tiền lãi là 13,4 triệu đồng.', 'Interest rates 3%, 4%, 7% per year; the total interest is 13.4 million VND.'), tex: T(r`0{,}03x + 0{,}04y + 0{,}07z = 13{,}4`, r`0.03x + 0.04y + 0.07z = 13.4`) },
    ],
    result: T(r`Giải bằng Gauss: $(x; y; z) = (40; 60; 140)$. Ông An đầu tư $40$ triệu vào quỹ thị trường tiền tệ, $60$ triệu vào trái phiếu chính phủ và $140$ triệu vào ngân hàng.`, r`By Gaussian elimination: $(x; y; z) = (40; 60; 140)$. Mr. An invested $40$ million in the money market fund, $60$ million in government bonds and $140$ million in the bank.`),
  },
  {
    id: 'vdung1',
    title: T('Mua văn phòng phẩm (Vận dụng 1)', 'Buying stationery (Application 1)'),
    unknowns: T(
      r`$x, y, z$ (nghìn đồng): số tiền Hà, Lan, Minh phải trả.`,
      r`$x, y, z$ (thousand VND): the amounts Ha, Lan, Minh must pay.`
    ),
    steps: [
      { say: T('Hà, Lan và Minh hết tổng cộng 820 nghìn đồng.', 'Ha, Lan and Minh spent 820 thousand VND in total.'), tex: T(r`x + y + z = 820`, r`x + y + z = 820`) },
      { say: T('Số tiền của Lan ít hơn một nửa số tiền của Hà là 5 nghìn đồng.', 'Lan’s amount is 5 thousand less than half of Ha’s amount.'), tex: T(r`y = \dfrac{x}{2} - 5 \iff x - 2y = 10`, r`y = \dfrac{x}{2} - 5 \iff x - 2y = 10`) },
      { say: T('Số tiền của Minh nhiều hơn của Lan là 210 nghìn đồng.', 'Minh’s amount is 210 thousand more than Lan’s.'), tex: T(r`z = y + 210 \iff -y + z = 210`, r`z = y + 210 \iff -y + z = 210`) },
    ],
    result: T(r`Giải hệ được $(x; y; z) = (310; 150; 360)$. Lan phải trả cho Hà $150$ nghìn đồng, Minh phải trả $360$ nghìn đồng (phần của Hà là $310$ nghìn đồng).`, r`Solving gives $(x; y; z) = (310; 150; 360)$. Lan must pay Ha $150$ thousand VND and Minh $360$ thousand VND (Ha’s own share is $310$ thousand VND).`),
  },
  {
    id: 'vdung2',
    title: T('Động vật có nguy cơ tuyệt chủng (Vận dụng 2)', 'Endangered animals (Application 2)'),
    unknowns: T(
      r`$x, y, z$ (%): tỉ lệ nhóm có vú, chim, cá trong các loài có nguy cơ tuyệt chủng.`,
      r`$x, y, z$ (%): the share of mammals, birds, fish among the endangered species.`
    ),
    steps: [
      { say: T('Ba nhóm có vú, chim và cá chiếm 55% các loài có nguy cơ tuyệt chủng.', 'Mammals, birds and fish make up 55% of the endangered species.'), tex: T(r`x + y + z = 55`, r`x + y + z = 55`) },
      { say: T('Nhóm chim chiếm nhiều hơn 0,7% so với nhóm cá.', 'The bird group is 0.7% more than the fish group.'), tex: T(r`y = z + 0{,}7 \iff y - z = 0{,}7`, r`y = z + 0.7 \iff y - z = 0.7`) },
      { say: T('Nhóm cá chiếm nhiều hơn 1,5% so với động vật có vú.', 'The fish group is 1.5% more than the mammal group.'), tex: T(r`z = x + 1{,}5 \iff -x + z = 1{,}5`, r`z = x + 1.5 \iff -x + z = 1.5`) },
    ],
    result: T(r`Giải hệ được $(x; y; z) = (17{,}1; 19{,}3; 18{,}6)$. Nhóm có vú chiếm $17{,}1\%$, chim chiếm $19{,}3\%$, cá chiếm $18{,}6\%$.`, r`Solving gives $(x; y; z) = (17.1; 19.3; 18.6)$. Mammals make up $17.1\%$, birds $19.3\%$ and fish $18.6\%$.`),
  },
];

// ---------------------------------------------------------------------
// 5. SGK TƯƠNG TÁC (Tab 3) – theo đúng thứ tự trang 5 → 14
//    pageEnd: bài kéo sang trang kế (hiển thị "Trang 6–7")
//    hint: mỗi DÒNG là một bước gợi ý · solution: mỗi dòng là một bước/ý
//    teacherNote: ghi chú cho giáo viên – KHÔNG hiển thị cho học sinh
// ---------------------------------------------------------------------
export type SgkItem = {
  id: string; page: number; pageEnd?: number; sectionId: string;
  kind: 'khoi-dong' | 'hd' | 'vd' | 'lt' | 'vdung' | 'bt';
  level: Level; name: Bi; problem: Bi; hint: Bi; solution: Bi;
  plots?: Plot[]; teacherNote?: string;
};

const VD1B: Cell[][] = [[-2, 1, 1, -3], [5, 1, -3, 16], [1, 2, 0, 5]];
const LT1B: Cell[][] = [[-1, 1, 1, 4], [2, 1, -3, -1], [3, 0, -2, -7]];
const VD2: Cell[][] = [[1, 1, -2, 4], [0, 3, 1, 2], [0, 0, -1, 1]];
const LT2: Cell[][] = [[2, 0, 0, 3], [1, 1, 0, 2], [2, -2, 1, -1]];

export const SGK_ITEMS: SgkItem[] = [
  {
    id: 'mo-dau', page: 5, sectionId: 'muc-4', kind: 'khoi-dong', level: 'standard',
    name: T('Mở đầu', 'Opening situation'),
    problem: T(LESSON_META.openingQuestion.vi, LESSON_META.openingQuestion.en),
    hint: T(
      r`Gọi $x, y, z$ (triệu đồng) lần lượt là số tiền đầu tư vào quỹ thị trường tiền tệ, trái phiếu chính phủ và ngân hàng.
Câu “đầu tư $240$ triệu đồng vào ba quỹ” cho phương trình nào?
“Ngân hàng nhiều hơn trái phiếu chính phủ $80$ triệu đồng”: viết $z$ theo $y$.
Tiền lãi: $3\%$ của $x$ là $0{,}03x$; làm tương tự với $y$ và $z$, tổng các tiền lãi bằng $13{,}4$.
Có ba phương trình, ba ẩn: giải bằng phương pháp Gauss ở các mục sau (kết quả ở Ví dụ 6, trang 11).`,
      r`Let $x, y, z$ (million VND) be the amounts invested in the money market fund, government bonds and the bank.
What equation does “invests $240$ million VND in three funds” give?
“The bank gets $80$ million VND more than government bonds”: write $z$ in terms of $y$.
Interest: $3\%$ of $x$ is $0.03x$; do the same for $y$ and $z$; the interests add up to $13.4$.
Three equations, three unknowns: solve by Gaussian elimination in the next sections (the result is in Example 6, page 11).`
    ),
    solution: T(
      r`Gọi $x, y, z$ (triệu đồng) lần lượt là số tiền ông An đầu tư vào quỹ thị trường tiền tệ, trái phiếu chính phủ và ngân hàng (điều kiện $x, y, z > 0$).
Tổng số tiền đầu tư: $x + y + z = 240$.
Số tiền vào ngân hàng nhiều hơn vào trái phiếu chính phủ là $80$ triệu đồng: $z = y + 80$ hay $-y + z = 80$.
Tổng tiền lãi sau một năm: $0{,}03x + 0{,}04y + 0{,}07z = 13{,}4$.
Ta được hệ phương trình bậc nhất ba ẩn: ${sv(VD6)}
Giải bằng phương pháp Gauss (xem Ví dụ 6, trang 11) ta được $(x; y; z) = (40; 60; 140)$.
Vậy ông An đầu tư $40$ triệu đồng vào quỹ thị trường tiền tệ, $60$ triệu đồng vào trái phiếu chính phủ và $140$ triệu đồng vào ngân hàng.`,
      r`Let $x, y, z$ (million VND) be the amounts Mr. An invests in the money market fund, government bonds and the bank (conditions $x, y, z > 0$).
Total invested: $x + y + z = 240$.
The bank amount is $80$ million VND more than the bond amount: $z = y + 80$, i.e. $-y + z = 80$.
Total interest after one year: $0.03x + 0.04y + 0.07z = 13.4$.
We get a linear system in three unknowns: ${se(VD6)}
Gaussian elimination (see Example 6, page 11) gives $(x; y; z) = (40; 60; 140)$.
So Mr. An invested $40$ million VND in the money market fund, $60$ million VND in government bonds and $140$ million VND in the bank.`
    ),
  },
  {
    id: 'hd1', page: 6, sectionId: 'muc-1', kind: 'hd', level: 'basic',
    name: T('HĐ1 – Khái niệm hệ phương trình bậc nhất ba ẩn', 'Activity 1 – The concept of a linear system in three unknowns'),
    problem: T(
      r`Xét hệ phương trình với các ẩn là $x, y, z$ sau:
${sv(HD1)}
a) Mỗi phương trình của hệ trên có bậc mấy đối với các ẩn $x, y, z$?
b) Thử lại rằng bộ ba số $(x; y; z) = (1; 3; -2)$ thoả mãn cả ba phương trình của hệ.
c) Bằng cách thay trực tiếp vào hệ, hãy kiểm tra xem bộ ba số $(1; 1; 2)$ có thoả mãn hệ phương trình đã cho không.`,
      r`Consider the following system with unknowns $x, y, z$:
${se(HD1)}
a) What is the degree of each equation of the system in the unknowns $x, y, z$?
b) Check that the triple $(x; y; z) = (1; 3; -2)$ satisfies all three equations of the system.
c) By direct substitution, check whether the triple $(1; 1; 2)$ satisfies the given system.`
    ),
    hint: T(
      r`a) Quan sát số mũ của $x, y, z$ trong từng phương trình.
b) Thay $x = 1$, $y = 3$, $z = -2$ vào vế trái của phương trình thứ nhất rồi so với vế phải $2$.
b) Làm tương tự với phương trình thứ hai (vế phải $1$) và phương trình thứ ba (vế phải $-1$).
c) Thay $(1; 1; 2)$ vào phương trình thứ nhất: $1 + 1 + 2$ bằng bao nhiêu?`,
      r`a) Look at the exponents of $x, y, z$ in each equation.
b) Substitute $x = 1$, $y = 3$, $z = -2$ into the left side of the first equation and compare with the right side $2$.
b) Do the same for the second equation (right side $1$) and the third (right side $-1$).
c) Substitute $(1; 1; 2)$ into the first equation: what is $1 + 1 + 2$?`
    ),
    solution: T(
      r`a) Mỗi phương trình của hệ đều có bậc nhất đối với từng ẩn $x, y, z$ (đây là ba phương trình bậc nhất ba ẩn).
b) Thay $(x; y; z) = (1; 3; -2)$: phương trình thứ nhất $1 + 3 + (-2) = 2$; phương trình thứ hai $1 + 2 \cdot 3 + 3 \cdot (-2) = 1 + 6 - 6 = 1$; phương trình thứ ba $2 \cdot 1 + 3 + 3 \cdot (-2) = 2 + 3 - 6 = -1$.
Cả ba đẳng thức đều đúng nên $(1; 3; -2)$ thoả mãn cả ba phương trình (gọi là một nghiệm của hệ).
c) Thay $(1; 1; 2)$ vào phương trình thứ nhất: $1 + 1 + 2 = 4 \ne 2$. Vậy $(1; 1; 2)$ không thoả mãn hệ đã cho.`,
      r`a) Each equation of the system is of degree one in each of $x, y, z$ (they are three linear equations in three unknowns).
b) Substitute $(x; y; z) = (1; 3; -2)$: first equation $1 + 3 + (-2) = 2$; second equation $1 + 2 \cdot 3 + 3 \cdot (-2) = 1 + 6 - 6 = 1$; third equation $2 \cdot 1 + 3 + 3 \cdot (-2) = 2 + 3 - 6 = -1$.
All three equalities hold, so $(1; 3; -2)$ satisfies all three equations (it is called a solution of the system).
c) Substitute $(1; 1; 2)$ into the first equation: $1 + 1 + 2 = 4 \ne 2$. So $(1; 1; 2)$ does not satisfy the system.`
    ),
  },
  {
    id: 'vd1', page: 6, pageEnd: 7, sectionId: 'muc-1', kind: 'vd', level: 'basic',
    name: T('Ví dụ 1', 'Example 1'),
    problem: T(
      r`Hệ phương trình nào dưới đây là hệ phương trình bậc nhất ba ẩn? Kiểm tra xem bộ ba số $(1; 2; -3)$ có phải là một nghiệm của hệ phương trình bậc nhất ba ẩn đó không.
a) ${svr(['2x + 3y - 5z = 13', '4x - 2y - 3z = 3', '-x + 2y + 4z^2 = -1'])}
b) ${sv(VD1B)}`,
      r`Which of the following systems is a linear system in three unknowns? Check whether the triple $(1; 2; -3)$ is a solution of that linear system.
a) ${svr(['2x + 3y - 5z = 13', '4x - 2y - 3z = 3', '-x + 2y + 4z^2 = -1'])}
b) ${se(VD1B)}`
    ),
    hint: T(
      r`Một hệ là bậc nhất ba ẩn khi MỌI phương trình đều bậc nhất đối với từng ẩn: hãy tìm xem có ẩn nào mang số mũ lớn hơn $1$ không.
Hệ a) có một phương trình chứa $z^2$.
Với hệ b), thay $x = 1$, $y = 2$, $z = -3$ lần lượt vào từng phương trình và tính vế trái.`,
      r`A system is linear in three unknowns when EVERY equation is of degree one in each unknown: look for any exponent greater than $1$.
System a) has an equation containing $z^2$.
For system b), substitute $x = 1$, $y = 2$, $z = -3$ into each equation in turn and compute the left side.`
    ),
    solution: T(
      r`Hệ phương trình ở câu a) không phải là hệ phương trình bậc nhất vì phương trình thứ ba chứa $z^2$.
Hệ phương trình ở câu b) là hệ phương trình bậc nhất ba ẩn. Thay $x = 1$; $y = 2$; $z = -3$ vào các phương trình trong hệ ta được: $-2 + 2 - 3 = -3$; $5 + 2 + 9 = 16$; $1 + 4 = 5$, tức là $-3 = -3$; $16 = 16$; $5 = 5$.
Bộ ba số $(1; 2; -3)$ nghiệm đúng cả ba phương trình của hệ.
Do đó $(1; 2; -3)$ là một nghiệm của hệ.`,
      r`The system in part a) is not linear because the third equation contains $z^2$.
The system in part b) is a linear system in three unknowns. Substituting $x = 1$; $y = 2$; $z = -3$ into the equations gives: $-2 + 2 - 3 = -3$; $5 + 2 + 9 = 16$; $1 + 4 = 5$, that is $-3 = -3$; $16 = 16$; $5 = 5$.
The triple $(1; 2; -3)$ satisfies all three equations of the system.
Hence $(1; 2; -3)$ is a solution of the system.`
    ),
  },
  {
    id: 'lt1', page: 7, sectionId: 'muc-1', kind: 'lt', level: 'basic',
    name: T('Luyện tập 1', 'Practice 1'),
    problem: T(
      r`Hệ nào dưới đây là hệ phương trình bậc nhất ba ẩn? Kiểm tra xem bộ ba số $(-3; 2; -1)$ có phải là nghiệm của hệ phương trình bậc nhất ba ẩn đó không.
a) ${svr(['x + 2y - 3z = 1', '2x - 3y + 7z = 15', '3x^2 - 4y + z = -3'])}
b) ${sv(LT1B)}`,
      r`Which of the following systems is a linear system in three unknowns? Check whether the triple $(-3; 2; -1)$ is a solution of that linear system.
a) ${svr(['x + 2y - 3z = 1', '2x - 3y + 7z = 15', '3x^2 - 4y + z = -3'])}
b) ${se(LT1B)}`
    ),
    hint: T(
      r`Tìm phương trình có số mũ lớn hơn $1$ ở hệ a).
Ở hệ b), phương trình thứ ba $3x - 2z = -7$ thiếu ẩn $y$ (hệ số của $y$ bằng $0$) nhưng vẫn là bậc nhất.
Thay $x = -3$, $y = 2$, $z = -1$ vào từng phương trình của hệ b).`,
      r`Find the equation with an exponent greater than $1$ in system a).
In system b), the third equation $3x - 2z = -7$ has no $y$ (its coefficient is $0$) but is still linear.
Substitute $x = -3$, $y = 2$, $z = -1$ into each equation of system b).`
    ),
    solution: T(
      r`a) Không phải hệ bậc nhất vì phương trình thứ ba chứa $x^2$.
b) Là hệ phương trình bậc nhất ba ẩn. Thay $x = -3$; $y = 2$; $z = -1$: $-(-3) + 2 + (-1) = 3 + 2 - 1 = 4$; $2 \cdot (-3) + 2 - 3 \cdot (-1) = -6 + 2 + 3 = -1$; $3 \cdot (-3) - 2 \cdot (-1) = -9 + 2 = -7$.
Cả ba đẳng thức đều đúng nên $(-3; 2; -1)$ là một nghiệm của hệ b).`,
      r`a) It is not a linear system because the third equation contains $x^2$.
b) It is a linear system in three unknowns. Substitute $x = -3$; $y = 2$; $z = -1$: $-(-3) + 2 + (-1) = 3 + 2 - 1 = 4$; $2 \cdot (-3) + 2 - 3 \cdot (-1) = -6 + 2 + 3 = -1$; $3 \cdot (-3) - 2 \cdot (-1) = -9 + 2 = -7$.
All three equalities hold, so $(-3; 2; -1)$ is a solution of system b).`
    ),
  },
  {
    id: 'hd2', page: 7, sectionId: 'muc-2', kind: 'hd', level: 'basic',
    name: T('HĐ2 – Hệ bậc nhất ba ẩn có dạng tam giác', 'Activity 2 – A triangular linear system'),
    problem: T(
      r`Cho hệ phương trình
${sv(HD2)}
Từ phương trình cuối hãy tính $z$, sau đó thay vào phương trình thứ hai để tìm $y$, cuối cùng thay $y$ và $z$ vào phương trình đầu để tìm $x$.`,
      r`Given the system
${se(HD2)}
From the last equation compute $z$, then substitute into the second equation to find $y$, and finally substitute $y$ and $z$ into the first equation to find $x$.`
    ),
    hint: T(
      r`Phương trình cuối chỉ có một ẩn: $2z = 4$.
Thay $z$ vào phương trình thứ hai $y + z = 7$ để tìm $y$.
Thay $y$ và $z$ vào phương trình thứ nhất $x + y - 2z = 3$ để tìm $x$.`,
      r`The last equation has only one unknown: $2z = 4$.
Substitute $z$ into the second equation $y + z = 7$ to find $y$.
Substitute $y$ and $z$ into the first equation $x + y - 2z = 3$ to find $x$.`
    ),
    solution: T(
      r`Từ phương trình cuối: $2z = 4$ nên $z = 2$.
Thay $z = 2$ vào phương trình thứ hai: $y + 2 = 7$ nên $y = 5$.
Thay $y = 5$, $z = 2$ vào phương trình thứ nhất: $x + 5 - 4 = 3$ nên $x = 2$.
Vậy nghiệm của hệ là $(x; y; z) = (2; 5; 2)$.
(Kiểm tra: $2 + 5 - 4 = 3$; $5 + 2 = 7$; $2 \cdot 2 = 4$.)`,
      r`From the last equation: $2z = 4$, so $z = 2$.
Substitute $z = 2$ into the second equation: $y + 2 = 7$, so $y = 5$.
Substitute $y = 5$, $z = 2$ into the first equation: $x + 5 - 4 = 3$, so $x = 2$.
So the solution of the system is $(x; y; z) = (2; 5; 2)$.
(Check: $2 + 5 - 4 = 3$; $5 + 2 = 7$; $2 \cdot 2 = 4$.)`
    ),
  },
  {
    id: 'vd2', page: 7, sectionId: 'muc-2', kind: 'vd', level: 'basic',
    name: T('Ví dụ 2', 'Example 2'),
    problem: T(r`Giải hệ phương trình ${sv(VD2)}`, r`Solve the system ${se(VD2)}`),
    hint: T(
      r`Bắt đầu từ phương trình chỉ chứa một ẩn: $-z = 1$.
Thay $z$ vừa tìm vào phương trình thứ hai $3y + z = 2$.
Thay $y$ và $z$ vào phương trình thứ nhất.`,
      r`Start with the equation containing a single unknown: $-z = 1$.
Substitute the $z$ you found into the second equation $3y + z = 2$.
Substitute $y$ and $z$ into the first equation.`
    ),
    solution: T(
      r`Từ phương trình thứ ba ta có $z = -1$.
Thay $z = -1$ vào phương trình thứ hai ta có $3y - 1 = 2$ hay $y = 1$.
Với $y, z$ tìm được, thay vào phương trình thứ nhất ta được $x + 1 + 2 = 4$ hay $x = 1$.
Vậy nghiệm của hệ đã cho là $(x; y; z) = (1; 1; -1)$.`,
      r`From the third equation we have $z = -1$.
Substituting $z = -1$ into the second equation gives $3y - 1 = 2$, i.e. $y = 1$.
Substituting $y, z$ into the first equation gives $x + 1 + 2 = 4$, i.e. $x = 1$.
So the solution of the given system is $(x; y; z) = (1; 1; -1)$.`
    ),
  },
  {
    id: 'lt2', page: 8, sectionId: 'muc-2', kind: 'lt', level: 'basic',
    name: T('Luyện tập 2', 'Practice 2'),
    problem: T(r`Giải hệ phương trình ${sv(LT2)}`, r`Solve the system ${se(LT2)}`),
    hint: T(
      r`Lần này phương trình chỉ có một ẩn nằm ở ĐẦU: $2x = 3$.
Thay $x$ vào phương trình thứ hai $x + y = 2$ để tìm $y$.
Thay $x, y$ vào phương trình thứ ba để tìm $z$.`,
      r`This time the equation with a single unknown is at the TOP: $2x = 3$.
Substitute $x$ into the second equation $x + y = 2$ to find $y$.
Substitute $x, y$ into the third equation to find $z$.`
    ),
    solution: T(
      r`Từ phương trình thứ nhất: $2x = 3$ nên $x = \dfrac{3}{2}$.
Thay vào phương trình thứ hai: $\dfrac{3}{2} + y = 2$ nên $y = \dfrac{1}{2}$.
Thay vào phương trình thứ ba: $2 \cdot \dfrac{3}{2} - 2 \cdot \dfrac{1}{2} + z = -1$ hay $3 - 1 + z = -1$ nên $z = -3$.
Vậy nghiệm của hệ là $(x; y; z) = \left(\dfrac{3}{2}; \dfrac{1}{2}; -3\right)$.`,
      r`From the first equation: $2x = 3$, so $x = \dfrac{3}{2}$.
Substitute into the second equation: $\dfrac{3}{2} + y = 2$, so $y = \dfrac{1}{2}$.
Substitute into the third equation: $2 \cdot \dfrac{3}{2} - 2 \cdot \dfrac{1}{2} + z = -1$, i.e. $3 - 1 + z = -1$, so $z = -3$.
So the solution of the system is $(x; y; z) = \left(\dfrac{3}{2}; \dfrac{1}{2}; -3\right)$.`
    ),
  },
  {
    id: 'hd3', page: 8, sectionId: 'muc-2', kind: 'hd', level: 'standard',
    name: T('HĐ3 – Giải hệ bằng phương pháp Gauss', 'Activity 3 – Solving a system by Gaussian elimination'),
    problem: T(
      r`Cho hệ phương trình
${sv(HD3)}
a) Khử ẩn $x$ của phương trình thứ hai bằng cách cộng phương trình này với phương trình thứ nhất theo từng vế tương ứng. Viết phương trình nhận được (phương trình này không còn chứa ẩn $x$ và là phương trình thứ hai của hệ mới, tương đương với hệ ban đầu).
b) Khử ẩn $x$ của phương trình thứ ba bằng cách nhân phương trình thứ nhất với $-2$ rồi cộng với phương trình thứ ba theo từng vế tương ứng. Viết phương trình thứ ba mới nhận được. Từ đó viết hệ mới nhận được sau hai bước trên (đã khử $x$ ở hai phương trình cuối).
c) Làm tương tự đối với hệ mới nhận được ở câu b), từ phương trình thứ hai và thứ ba khử ẩn $y$ ở phương trình thứ ba. Viết hệ dạng tam giác nhận được.
d) Giải hệ dạng tam giác nhận được ở câu c). Từ đó suy ra nghiệm của hệ đã cho.`,
      r`Given the system
${se(HD3)}
a) Eliminate $x$ from the second equation by adding it to the first equation side by side. Write the equation obtained (it no longer contains $x$ and is the second equation of the new system, equivalent to the original one).
b) Eliminate $x$ from the third equation by multiplying the first equation by $-2$ and adding it to the third equation side by side. Write the new third equation. Then write the new system obtained after these two steps ($x$ eliminated from the last two equations).
c) Do the same for the system from part b): using the second and third equations, eliminate $y$ from the third equation. Write the triangular system obtained.
d) Solve the triangular system from part c). Deduce the solution of the given system.`
    ),
    hint: T(
      r`a) Cộng: $(-x + y + 6z = 13) + (x + y - 2z = 3)$.
b) $-2 \cdot (x + y - 2z = 3)$ cho $-2x - 2y + 4z = -6$; cộng với phương trình thứ ba $2x + y - 9z = -5$.
c) Để khử $y$: nhân phương trình thứ ba (mới) với $2$ rồi cộng với phương trình thứ hai.
d) Giải ngược: tìm $z$ trước, rồi $y$, cuối cùng $x$.`,
      r`a) Add: $(-x + y + 6z = 13) + (x + y - 2z = 3)$.
b) $-2 \cdot (x + y - 2z = 3)$ gives $-2x - 2y + 4z = -6$; add it to the third equation $2x + y - 9z = -5$.
c) To eliminate $y$: multiply the (new) third equation by $2$ and add it to the second equation.
d) Back-substitute: find $z$ first, then $y$, finally $x$.`
    ),
    solution: T(
      r`a) Cộng phương trình thứ hai với phương trình thứ nhất theo từng vế: $2y + 4z = 16$ (hay $y + 2z = 8$).
b) Nhân phương trình thứ nhất với $-2$ được $-2x - 2y + 4z = -6$; cộng với phương trình thứ ba: $-y - 5z = -11$. Hệ mới: ${sv([[1, 1, -2, 3], [0, 2, 4, 16], [0, -1, -5, -11]])}
c) Nhân phương trình thứ ba với $2$ được $-2y - 10z = -22$; cộng với phương trình thứ hai $2y + 4z = 16$ ta có $-6z = -6$. Hệ dạng tam giác: ${sv([[1, 1, -2, 3], [0, 2, 4, 16], [0, 0, -6, -6]])}
d) Từ phương trình cuối $z = 1$. Thay vào phương trình thứ hai: $2y + 4 = 16$ nên $y = 6$. Thay vào phương trình thứ nhất: $x + 6 - 2 = 3$ nên $x = -1$.
Vậy nghiệm của hệ đã cho là $(x; y; z) = (-1; 6; 1)$.
(Kiểm tra: $-1 + 6 - 2 = 3$; $1 + 6 + 6 = 13$; $-2 + 6 - 9 = -5$.)`,
      r`a) Add the second equation to the first side by side: $2y + 4z = 16$ (i.e. $y + 2z = 8$).
b) Multiplying the first equation by $-2$ gives $-2x - 2y + 4z = -6$; adding to the third equation: $-y - 5z = -11$. New system: ${se([[1, 1, -2, 3], [0, 2, 4, 16], [0, -1, -5, -11]])}
c) Multiplying the third equation by $2$ gives $-2y - 10z = -22$; adding to the second equation $2y + 4z = 16$ we get $-6z = -6$. Triangular system: ${se([[1, 1, -2, 3], [0, 2, 4, 16], [0, 0, -6, -6]])}
d) From the last equation $z = 1$. Substituting into the second equation: $2y + 4 = 16$, so $y = 6$. Substituting into the first equation: $x + 6 - 2 = 3$, so $x = -1$.
So the solution of the given system is $(x; y; z) = (-1; 6; 1)$.
(Check: $-1 + 6 - 2 = 3$; $1 + 6 + 6 = 13$; $-2 + 6 - 9 = -5$.)`
    ),
    teacherNote: 'HĐ3 dẫn dắt ba phép biến đổi Gauss ở khung kiến thức trang 8. Có thể cho học sinh gọi tên phép biến đổi dùng ở mỗi câu (b: nhân rồi cộng; c: nhân rồi cộng).',
  },
  {
    id: 'vd3', page: 8, pageEnd: 9, sectionId: 'muc-2', kind: 'vd', level: 'standard',
    name: T('Ví dụ 3', 'Example 3'),
    problem: T(r`Giải hệ phương trình sau bằng phương pháp Gauss ${sv(VD3)}`, r`Solve the following system by Gaussian elimination ${se(VD3)}`),
    hint: T(
      r`Hệ số của $x$ ở phương trình thứ nhất bằng $1$: dùng nó để khử $x$ ở hai phương trình dưới.
Nhân phương trình thứ nhất với $-7$ rồi cộng với phương trình thứ hai.
Nhân phương trình thứ nhất với $5$ rồi cộng với phương trình thứ ba.
Khử $y$ ở phương trình thứ ba: nhân phương trình thứ hai với $3$ rồi cộng với phương trình thứ ba.
Giải ngược từ dưới lên.`,
      r`The coefficient of $x$ in the first equation is $1$: use it to eliminate $x$ from the two lower equations.
Multiply the first equation by $-7$ and add it to the second.
Multiply the first equation by $5$ and add it to the third.
Eliminate $y$ from the third equation: multiply the second equation by $3$ and add it to the third.
Back-substitute from the bottom.`
    ),
    solution: T(
      r`Nhân hai vế của phương trình thứ nhất với $(-7)$ rồi cộng với phương trình thứ hai theo từng vế tương ứng ta được hệ (đã khử $x$ ở phương trình thứ hai): ${sv([[1, 1, 1, 2], [0, -4, -6, -10], [-5, 7, -2, 5]])}
Nhân hai vế của phương trình thứ nhất với $5$ rồi cộng với phương trình thứ ba ta được hệ (đã khử $x$ ở phương trình cuối): ${sv([[1, 1, 1, 2], [0, -4, -6, -10], [0, 12, 3, 15]])}
Nhân hai vế của phương trình thứ hai với $3$ rồi cộng với phương trình thứ ba ta được hệ tương đương dạng tam giác: ${sv([[1, 1, 1, 2], [0, -4, -6, -10], [0, 0, -15, -15]])}
Từ phương trình thứ ba ta có $z = 1$. Thế vào phương trình thứ hai được $y = 1$. Cuối cùng ta có $x = 2 - 1 - 1 = 0$.
Vậy nghiệm của hệ phương trình là $(x; y; z) = (0; 1; 1)$. (Hệ có nghiệm duy nhất.)`,
      r`Multiply both sides of the first equation by $(-7)$ and add to the second equation side by side to get the system (with $x$ eliminated from the second equation): ${se([[1, 1, 1, 2], [0, -4, -6, -10], [-5, 7, -2, 5]])}
Multiply both sides of the first equation by $5$ and add to the third equation to get (with $x$ eliminated from the last equation): ${se([[1, 1, 1, 2], [0, -4, -6, -10], [0, 12, 3, 15]])}
Multiply both sides of the second equation by $3$ and add to the third equation to get an equivalent triangular system: ${se([[1, 1, 1, 2], [0, -4, -6, -10], [0, 0, -15, -15]])}
From the third equation $z = 1$. Substituting into the second equation gives $y = 1$. Finally $x = 2 - 1 - 1 = 0$.
So the solution of the system is $(x; y; z) = (0; 1; 1)$. (The system has a unique solution.)`
    ),
  },
  {
    id: 'vd4', page: 9, pageEnd: 10, sectionId: 'muc-2', kind: 'vd', level: 'standard',
    name: T('Ví dụ 4', 'Example 4'),
    problem: T(r`Giải hệ phương trình ${sv(VD4)}`, r`Solve the system ${se(VD4)}`),
    hint: T(
      r`Đổi chỗ phương trình thứ nhất và thứ hai để $x$ có hệ số $1$.
Nhân phương trình thứ nhất (mới) với $-2$ rồi cộng với phương trình thứ hai; nhân với $-5$ rồi cộng với phương trình thứ ba.
Hai phương trình còn lại (chỉ chứa $y, z$) có vế trái giống nhau nhưng vế phải khác nhau: kết luận gì?`,
      r`Swap the first and second equations so that $x$ has coefficient $1$.
Multiply the (new) first equation by $-2$ and add to the second; multiply by $-5$ and add to the third.
The two remaining equations (only $y, z$) have the same left side but different right sides: what does that mean?`
    ),
    solution: T(
      r`Đổi chỗ phương trình thứ nhất và phương trình thứ hai ta được hệ phương trình: ${sv([[1, 1, 1, 3], [2, 1, -1, 5], [5, 4, 2, 10]])}
Nhân hai vế của phương trình thứ nhất của hệ với $(-2)$ rồi cộng với phương trình thứ hai theo từng vế tương ứng ta được hệ phương trình (đã khử $x$ ở phương trình thứ hai): ${sv([[1, 1, 1, 3], [0, -1, -3, -1], [5, 4, 2, 10]])}
Nhân hai vế của phương trình thứ nhất của hệ với $(-5)$ rồi cộng với phương trình thứ ba theo từng vế tương ứng ta được hệ phương trình (đã khử $x$ ở phương trình cuối): ${sv([[1, 1, 1, 3], [0, -1, -3, -1], [0, -1, -3, -5]])}
Từ hai phương trình cuối, suy ra $-1 = -5$, điều này vô lí.
Vậy hệ ban đầu vô nghiệm.`,
      r`Swap the first and second equations to get the system: ${se([[1, 1, 1, 3], [2, 1, -1, 5], [5, 4, 2, 10]])}
Multiply both sides of the first equation by $(-2)$ and add to the second equation side by side to get (with $x$ eliminated from the second equation): ${se([[1, 1, 1, 3], [0, -1, -3, -1], [5, 4, 2, 10]])}
Multiply both sides of the first equation by $(-5)$ and add to the third equation to get (with $x$ eliminated from the last equation): ${se([[1, 1, 1, 3], [0, -1, -3, -1], [0, -1, -3, -5]])}
From the last two equations we get $-1 = -5$, which is absurd.
So the original system has no solution.`
    ),
  },
  {
    id: 'vd5', page: 10, sectionId: 'muc-2', kind: 'vd', level: 'standard',
    name: T('Ví dụ 5', 'Example 5'),
    problem: T(r`Giải hệ phương trình sau ${sv(VD5)}`, r`Solve the following system ${se(VD5)}`),
    hint: T(
      r`Đổi chỗ phương trình thứ nhất và thứ hai để $x$ có hệ số $1$.
Nhân phương trình thứ nhất (mới) với $-5$ rồi cộng với phương trình thứ hai; nhân với $-3$ rồi cộng với phương trình thứ ba.
So sánh hai phương trình còn lại: chúng giống nhau, nên chỉ còn hệ hai phương trình (dạng hình thang).
Cho $y$ là ẩn tự do: tìm $z$ theo $y$ rồi $x$ theo $y$.`,
      r`Swap the first and second equations so that $x$ has coefficient $1$.
Multiply the (new) first equation by $-5$ and add to the second; multiply by $-3$ and add to the third.
Compare the two remaining equations: they are identical, so only two equations remain (trapezoidal form).
Take $y$ as the free unknown: find $z$ in terms of $y$, then $x$ in terms of $y$.`
    ),
    solution: T(
      r`Trước hết ta đổi chỗ phương trình thứ nhất và thứ hai: ${sv([[1, -1, -1, -1], [5, 1, -4, 2], [3, 3, -2, 4]])}
Nhân hai vế của phương trình thứ nhất với $(-5)$ rồi cộng với phương trình thứ hai theo từng vế tương ứng ta được hệ phương trình (đã khử $x$ ở phương trình thứ hai): ${sv([[1, -1, -1, -1], [0, 6, 1, 7], [3, 3, -2, 4]])}
Nhân hai vế của phương trình thứ nhất của hệ với $(-3)$ rồi cộng với phương trình thứ ba theo từng vế tương ứng ta được hệ phương trình (đã khử $x$ ở phương trình cuối): ${sv([[1, -1, -1, -1], [0, 6, 1, 7], [0, 6, 1, 7]])}
Nhận thấy phương trình thứ hai và thứ ba của hệ giống nhau. Như vậy, ta được hệ tương đương dạng hình thang: ${sv([[1, -1, -1, -1], [0, 6, 1, 7]])}
Rút $z$ theo $y$ từ phương trình thứ hai của hệ ta được $z = 7 - 6y$. Thế vào phương trình thứ nhất ta được $x - y - 7 + 6y = -1$ hay $x = -5y + 6$.
Vậy hệ đã cho có vô số nghiệm và tập nghiệm của hệ là $S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}$.
Nhận xét: Hệ phương trình bậc nhất ba ẩn có thể có nghiệm duy nhất, vô nghiệm hoặc có vô số nghiệm.`,
      r`First swap the first and second equations: ${se([[1, -1, -1, -1], [5, 1, -4, 2], [3, 3, -2, 4]])}
Multiply both sides of the first equation by $(-5)$ and add to the second equation side by side to get (with $x$ eliminated from the second equation): ${se([[1, -1, -1, -1], [0, 6, 1, 7], [3, 3, -2, 4]])}
Multiply both sides of the first equation by $(-3)$ and add to the third equation side by side to get (with $x$ eliminated from the last equation): ${se([[1, -1, -1, -1], [0, 6, 1, 7], [0, 6, 1, 7]])}
The second and third equations are identical. So we get an equivalent trapezoidal system: ${se([[1, -1, -1, -1], [0, 6, 1, 7]])}
Solving the second equation for $z$ gives $z = 7 - 6y$. Substituting into the first equation: $x - y - 7 + 6y = -1$, i.e. $x = -5y + 6$.
So the system has infinitely many solutions and its solution set is $S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}$.
Remark: A linear system in three unknowns can have a unique solution, no solution, or infinitely many solutions.`
    ),
    teacherNote: 'Có thể chọn ẩn tự do khác (ví dụ z) và nhận được tập nghiệm tương đương. Nhấn mạnh: hệ hình thang (hai phương trình, ba ẩn) luôn có vô số nghiệm nếu không mâu thuẫn.',
  },
  {
    id: 'lt3', page: 11, sectionId: 'muc-2', kind: 'lt', level: 'standard',
    name: T('Luyện tập 3', 'Practice 3'),
    problem: T(
      r`Giải các hệ phương trình sau:
a) ${sv([[2, 1, -3, 3], [1, 1, 3, 2], [3, -2, 1, -1]])}
b) ${sv([[4, 1, 3, -3], [2, 1, -1, 1], [5, 2, 0, 1]])}
c) ${sv([[1, 0, 2, -2], [2, 1, -1, 1], [4, 1, 3, -3]])}`,
      r`Solve the following systems:
a) ${se([[2, 1, -3, 3], [1, 1, 3, 2], [3, -2, 1, -1]])}
b) ${se([[4, 1, 3, -3], [2, 1, -1, 1], [5, 2, 0, 1]])}
c) ${se([[1, 0, 2, -2], [2, 1, -1, 1], [4, 1, 3, -3]])}`
    ),
    hint: T(
      r`a) Đổi chỗ phương trình thứ nhất và thứ hai để $x$ có hệ số $1$, rồi khử $x$ ở hai phương trình dưới.
b) Đổi chỗ để có hệ số $x$ nhỏ; sau khi khử $x$, hai phương trình chỉ chứa $y, z$ có vế trái giống nhau nhưng vế phải khác nhau.
c) Sau khi khử $x$ ở phương trình thứ hai và thứ ba, hai phương trình còn lại có giống nhau không?`,
      r`a) Swap the first and second equations so that $x$ has coefficient $1$, then eliminate $x$ from the two lower equations.
b) Swap to get a small coefficient of $x$; after eliminating $x$, the two equations in $y, z$ have the same left side but different right sides.
c) After eliminating $x$ from the second and third equations, are the two remaining equations identical?`
    ),
    solution: T(
      r`a) Đổi chỗ phương trình thứ nhất và thứ hai: ${sv([[1, 1, 3, 2], [2, 1, -3, 3], [3, -2, 1, -1]])}
Nhân phương trình thứ nhất với $(-2)$ rồi cộng phương trình thứ hai; nhân với $(-3)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 3, 2], [0, -1, -9, -1], [0, -5, -8, -7]])}
Nhân phương trình thứ hai với $(-5)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 3, 2], [0, -1, -9, -1], [0, 0, 37, -2]])}
Giải ngược: $z = -\dfrac{2}{37}$; $y = 1 - 9z = \dfrac{55}{37}$; $x = 2 - y - 3z = \dfrac{25}{37}$. Nghiệm: $(x; y; z) = \left(\dfrac{25}{37}; \dfrac{55}{37}; -\dfrac{2}{37}\right)$.
b) Đổi chỗ phương trình thứ nhất và thứ hai: ${sv([[2, 1, -1, 1], [4, 1, 3, -3], [5, 2, 0, 1]])}
Nhân phương trình thứ nhất với $(-2)$ rồi cộng phương trình thứ hai được $-y + 5z = -5$. Nhân phương trình thứ nhất với $(-5)$ và phương trình thứ ba với $2$ rồi cộng lại được $-y + 5z = -3$: ${sv([[2, 1, -1, 1], [0, -1, 5, -5], [0, -1, 5, -3]])}
Trừ hai phương trình cuối ta được $0 = 2$, điều vô lí. Vậy hệ vô nghiệm.
c) Nhân phương trình thứ nhất với $(-2)$ rồi cộng phương trình thứ hai: $y - 5z = 5$. Nhân phương trình thứ nhất với $(-4)$ rồi cộng phương trình thứ ba: $y - 5z = 5$. Hai phương trình giống nhau nên ta được hệ hình thang: ${sv([[1, 0, 2, -2], [0, 1, -5, 5]])}
Cho $z$ là ẩn tự do: $x = -2 - 2z$; $y = 5 + 5z$. Hệ có vô số nghiệm: $S = \{(-2 - 2z; 5 + 5z; z) \mid z \in \mathbb{R}\}$.`,
      r`a) Swap the first and second equations: ${se([[1, 1, 3, 2], [2, 1, -3, 3], [3, -2, 1, -1]])}
Multiply the first equation by $(-2)$ and add to the second; multiply by $(-3)$ and add to the third: ${se([[1, 1, 3, 2], [0, -1, -9, -1], [0, -5, -8, -7]])}
Multiply the second equation by $(-5)$ and add to the third: ${se([[1, 1, 3, 2], [0, -1, -9, -1], [0, 0, 37, -2]])}
Back-substitute: $z = -\dfrac{2}{37}$; $y = 1 - 9z = \dfrac{55}{37}$; $x = 2 - y - 3z = \dfrac{25}{37}$. Solution: $(x; y; z) = \left(\dfrac{25}{37}; \dfrac{55}{37}; -\dfrac{2}{37}\right)$.
b) Swap the first and second equations: ${se([[2, 1, -1, 1], [4, 1, 3, -3], [5, 2, 0, 1]])}
Multiply the first equation by $(-2)$ and add to the second to get $-y + 5z = -5$. Multiply the first equation by $(-5)$ and the third by $2$ and add to get $-y + 5z = -3$: ${se([[2, 1, -1, 1], [0, -1, 5, -5], [0, -1, 5, -3]])}
Subtracting the last two equations gives $0 = 2$, which is absurd. So the system has no solution.
c) Multiply the first equation by $(-2)$ and add to the second: $y - 5z = 5$. Multiply the first equation by $(-4)$ and add to the third: $y - 5z = 5$. The two equations are identical, so we get the trapezoidal system: ${se([[1, 0, 2, -2], [0, 1, -5, 5]])}
Take $z$ as the free unknown: $x = -2 - 2z$; $y = 5 + 5z$. The system has infinitely many solutions: $S = \{(-2 - 2z; 5 + 5z; z) \mid z \in \mathbb{R}\}$.`
    ),
    teacherNote: 'Ba bài là ba trường hợp: a) nghiệm duy nhất (số xấu, dùng máy tính để đối chiếu ở Luyện tập 4), b) vô nghiệm, c) vô số nghiệm.',
  },
  {
    id: 'vd6', page: 11, sectionId: 'muc-4', kind: 'vd', level: 'standard',
    name: T('Ví dụ 6 – Giải tình huống mở đầu', 'Example 6 – Solving the opening situation'),
    problem: T(
      r`Giải tình huống mở đầu (trang 5): ông An đã đầu tư bao nhiêu tiền vào mỗi loại quỹ? Gọi $x, y, z$ (triệu đồng) lần lượt là số tiền đầu tư của ông An vào ba quỹ: thị trường tiền tệ, trái phiếu chính phủ và một ngân hàng.`,
      r`Solve the opening situation (page 5): how much did Mr. An invest in each fund? Let $x, y, z$ (million VND) be the amounts Mr. An invests in the three funds: the money market fund, government bonds and a bank.`
    ),
    hint: T(
      r`Viết ba phương trình: tổng tiền đầu tư; chênh lệch giữa ngân hàng và trái phiếu; tổng tiền lãi.
Đưa hệ về dạng có $x$ ở phương trình đầu, rồi khử $x$ ở phương trình thứ ba bằng cách nhân phương trình thứ nhất với $-0{,}03$.
Khử $y$ ở phương trình thứ ba bằng cách nhân phương trình thứ hai với $0{,}01$ rồi cộng.`,
      r`Write three equations: total invested; the difference between the bank and the bonds; total interest.
Keep $x$ in the first equation, then eliminate $x$ from the third equation by multiplying the first equation by $-0.03$.
Eliminate $y$ from the third equation by multiplying the second equation by $0.01$ and adding.`
    ),
    solution: T(
      r`Gọi $x, y, z$ (triệu đồng) lần lượt là số tiền đầu tư vào ba quỹ: thị trường tiền tệ, trái phiếu chính phủ và một ngân hàng. Khi đó $x + y + z = 240$.
Vì số tiền đầu tư vào quỹ trong ngân hàng nhiều hơn quỹ trái phiếu chính phủ là $80$ triệu đồng nên $z = y + 80$, hay $-y + z = 80$.
Do tổng số tiền lãi trong một năm là $13{,}4$ triệu đồng nên $0{,}03x + 0{,}04y + 0{,}07z = 13{,}4$.
Từ đó, ta được hệ phương trình bậc nhất ba ẩn: ${sv(VD6)}
Ta giải hệ bằng phương pháp Gauss. Nhân hai vế của phương trình thứ nhất với $(-0{,}03)$ rồi cộng với phương trình thứ ba: ${sv([[1, 1, 1, 240], [0, -1, 1, 80], [0, '0,01', '0,04', '6,2']])}
Nhân hai vế của phương trình thứ hai với $0{,}01$ rồi cộng với phương trình thứ ba, ta được hệ dạng tam giác: ${sv([[1, 1, 1, 240], [0, -1, 1, 80], [0, 0, '0,05', 7]])}
Từ phương trình thứ ba ta có $z = 140$. Thế vào phương trình thứ hai được $y = 60$. Cuối cùng ta có $x = 240 - 140 - 60 = 40$.
Vậy số tiền ông An đầu tư vào quỹ thị trường tiền tệ, trái phiếu chính phủ và một ngân hàng lần lượt là $40$ triệu đồng, $60$ triệu đồng, $140$ triệu đồng.`,
      r`Let $x, y, z$ (million VND) be the amounts invested in the three funds: the money market fund, government bonds and a bank. Then $x + y + z = 240$.
Since the bank amount is $80$ million VND more than the bond amount, $z = y + 80$, i.e. $-y + z = 80$.
Since the total interest in one year is $13.4$ million VND, $0.03x + 0.04y + 0.07z = 13.4$.
So we get a linear system in three unknowns: ${se(VD6)}
We solve by Gaussian elimination. Multiply both sides of the first equation by $(-0.03)$ and add to the third equation: ${se([[1, 1, 1, 240], [0, -1, 1, 80], [0, '0,01', '0,04', '6,2']])}
Multiply both sides of the second equation by $0.01$ and add to the third equation to get a triangular system: ${se([[1, 1, 1, 240], [0, -1, 1, 80], [0, 0, '0,05', 7]])}
From the third equation $z = 140$. Substituting into the second equation gives $y = 60$. Finally $x = 240 - 140 - 60 = 40$.
So Mr. An invested $40$ million VND, $60$ million VND and $140$ million VND in the money market fund, government bonds and the bank respectively.`
    ),
  },
  {
    id: 'vdung1', page: 11, sectionId: 'muc-4', kind: 'vdung', level: 'advanced',
    name: T('Vận dụng 1', 'Application 1'),
    problem: T(
      r`Hà mua văn phòng phẩm cho nhóm bạn cùng lớp gồm Hà, Lan và Minh hết tổng cộng $820$ nghìn đồng. Hà quên không lưu hoá đơn của mỗi bạn, nhưng nhớ được rằng số tiền trả cho Lan ít hơn một nửa số tiền trả cho Hà là $5$ nghìn đồng, số tiền trả cho Minh nhiều hơn số tiền trả cho Lan là $210$ nghìn đồng. Hỏi mỗi bạn Lan và Minh phải trả cho Hà bao nhiêu tiền?`,
      r`Ha bought stationery for a group of classmates consisting of Ha, Lan and Minh, spending $820$ thousand VND in total. Ha forgot to keep each person’s receipt but remembers that Lan’s amount is $5$ thousand less than half of Ha’s amount, and Minh’s amount is $210$ thousand more than Lan’s. How much must Lan and Minh each pay Ha?`
    ),
    hint: T(
      r`Gọi $x, y, z$ (nghìn đồng) là số tiền của Hà, Lan, Minh.
“Lan ít hơn một nửa của Hà là $5$”: $y = \dfrac{x}{2} - 5$; nhân hai vế với $2$ để bỏ mẫu.
“Minh nhiều hơn Lan là $210$”: $z = y + 210$.
Lập hệ ba phương trình rồi giải bằng phương pháp Gauss.`,
      r`Let $x, y, z$ (thousand VND) be the amounts of Ha, Lan, Minh.
“Lan is $5$ less than half of Ha”: $y = \dfrac{x}{2} - 5$; multiply both sides by $2$ to clear the fraction.
“Minh is $210$ more than Lan”: $z = y + 210$.
Set up the three equations and solve by Gaussian elimination.`
    ),
    solution: T(
      r`Gọi $x, y, z$ (nghìn đồng) lần lượt là số tiền của Hà, Lan, Minh. Ta có $x + y + z = 820$.
$y = \dfrac{x}{2} - 5$ nên $x - 2y = 10$; $z = y + 210$ nên $-y + z = 210$.
Hệ phương trình: ${sv([[1, 1, 1, 820], [1, -2, 0, 10], [0, -1, 1, 210]])}
Nhân phương trình thứ nhất với $(-1)$ rồi cộng phương trình thứ hai: ${sv([[1, 1, 1, 820], [0, -3, -1, -810], [0, -1, 1, 210]])}
Nhân phương trình thứ ba với $(-3)$ rồi cộng phương trình thứ hai: ${sv([[1, 1, 1, 820], [0, -3, -1, -810], [0, 0, -4, -1440]])}
Suy ra $z = 360$; $-3y - 360 = -810$ nên $y = 150$; $x = 820 - 150 - 360 = 310$.
Vậy Lan phải trả cho Hà $150$ nghìn đồng và Minh phải trả cho Hà $360$ nghìn đồng (phần của Hà là $310$ nghìn đồng).
(Kiểm tra: $\dfrac{310}{2} - 5 = 150$; $150 + 210 = 360$; $310 + 150 + 360 = 820$.)`,
      r`Let $x, y, z$ (thousand VND) be the amounts of Ha, Lan, Minh. Then $x + y + z = 820$.
$y = \dfrac{x}{2} - 5$ gives $x - 2y = 10$; $z = y + 210$ gives $-y + z = 210$.
System: ${se([[1, 1, 1, 820], [1, -2, 0, 10], [0, -1, 1, 210]])}
Multiply the first equation by $(-1)$ and add to the second: ${se([[1, 1, 1, 820], [0, -3, -1, -810], [0, -1, 1, 210]])}
Multiply the third equation by $(-3)$ and add to the second: ${se([[1, 1, 1, 820], [0, -3, -1, -810], [0, 0, -4, -1440]])}
So $z = 360$; $-3y - 360 = -810$ gives $y = 150$; $x = 820 - 150 - 360 = 310$.
Lan must pay Ha $150$ thousand VND and Minh must pay Ha $360$ thousand VND (Ha’s own share is $310$ thousand VND).
(Check: $\dfrac{310}{2} - 5 = 150$; $150 + 210 = 360$; $310 + 150 + 360 = 820$.)`
    ),
  },
  {
    id: 'hd4', page: 12, sectionId: 'muc-3', kind: 'hd', level: 'basic',
    name: T('HĐ4 – Dùng máy tính cầm tay', 'Activity 4 – Using a handheld calculator'),
    problem: T(
      r`Dùng máy tính cầm tay để tìm nghiệm của hệ: ${sv(HD4)}`,
      r`Use a handheld calculator to find the solution of the system: ${se(HD4)}`
    ),
    hint: T(
      r`Vào chương trình giải hệ ba ẩn: ${K('MODE', '5', '2')}.
Nhập lần lượt các hệ số $a, b, c, d$ của từng phương trình, mỗi số kết thúc bằng ${K('=')}; số âm nhập bằng phím ${K('(-)')}.
Ấn ${K('=')} thêm một lần để xem $X$, rồi ấn ${K('=')} để xem $Y$ và $Z$.`,
      r`Open the three-unknown program: ${K('MODE', '5', '2')}.
Enter the coefficients $a, b, c, d$ of each equation in turn, ending each number with ${K('=')}; type negative numbers with ${K('(-)')}.
Press ${K('=')} once more to see $X$, then ${K('=')} to see $Y$ and $Z$.`
    ),
    solution: T(
      r`Ta ấn liên tiếp: ${K('MODE', '5', '2', '(-)', '2', '=', '(-)', '3', '=', '1', '=', '5', '=', '2', '=', '1', '=', '2', '=', '(-)', '3', '=', '(-)', '1', '=', '2', '=', '(-)', '3', '=', '2', '=', '=')}
Màn hình hiển thị $X = -4$, tức là $x = -4$.
Ấn tiếp phím ${K('=')} ta thấy màn hình hiện $Y = \dfrac{11}{7}$, tức là $y = \dfrac{11}{7}$.
Ấn tiếp phím ${K('=')} ta thấy màn hình hiện $Z = \dfrac{12}{7}$, tức là $z = \dfrac{12}{7}$.
Vậy nghiệm của hệ phương trình là $(x; y; z) = \left(-4; \dfrac{11}{7}; \dfrac{12}{7}\right)$.
(Kiểm tra phương trình thứ nhất: $-2 \cdot (-4) - 3 \cdot \dfrac{11}{7} + \dfrac{12}{7} = 8 - \dfrac{21}{7} = 5$.)`,
      r`Press in turn: ${K('MODE', '5', '2', '(-)', '2', '=', '(-)', '3', '=', '1', '=', '5', '=', '2', '=', '1', '=', '2', '=', '(-)', '3', '=', '(-)', '1', '=', '2', '=', '(-)', '3', '=', '2', '=', '=')}
The screen shows $X = -4$, i.e. $x = -4$.
Press ${K('=')} again: the screen shows $Y = \dfrac{11}{7}$, i.e. $y = \dfrac{11}{7}$.
Press ${K('=')} again: the screen shows $Z = \dfrac{12}{7}$, i.e. $z = \dfrac{12}{7}$.
So the solution of the system is $(x; y; z) = \left(-4; \dfrac{11}{7}; \dfrac{12}{7}\right)$.
(Check in the first equation: $-2 \cdot (-4) - 3 \cdot \dfrac{11}{7} + \dfrac{12}{7} = 8 - \dfrac{21}{7} = 5$.)`
    ),
    teacherNote: 'Dãy phím theo máy Casio fx-580VN X như trong sách. Các dòng máy khác có thể khác thứ tự phím; yêu cầu học sinh dùng máy để KIỂM TRA, không thay cho cách trình bày Gauss.',
  },
  {
    id: 'vd7', page: 13, sectionId: 'muc-3', kind: 'vd', level: 'basic',
    name: T('Ví dụ 7', 'Example 7'),
    problem: T(
      r`Dùng máy tính cầm tay tìm nghiệm của các hệ sau:
a) ${sv([[1, 1, 1, 7], [3, -2, 2, 5], [4, -1, 3, 10]])}
b) ${sv([[1, 1, 2, 9], [2, -1, 3, 9], [5, 2, 9, 36]])}`,
      r`Use a handheld calculator to find the solutions of the following systems:
a) ${se([[1, 1, 1, 7], [3, -2, 2, 5], [4, -1, 3, 10]])}
b) ${se([[1, 1, 2, 9], [2, -1, 3, 9], [5, 2, 9, 36]])}`
    ),
    hint: T(
      r`Nhập các hệ số từng hàng sau ${K('MODE', '5', '2')}: hàng $1$: $1, 1, 1, 7$; hàng $2$: $3, -2, 2, 5$; hàng $3$: $4, -1, 3, 10$.
Quan sát màn hình: có hiện $X$, $Y$, $Z$ không, hay hiện thông báo đặc biệt?
Thông báo No-Solution hay Infinite Sol cho biết điều gì?`,
      r`After ${K('MODE', '5', '2')} enter the coefficients row by row: row $1$: $1, 1, 1, 7$; row $2$: $3, -2, 2, 5$; row $3$: $4, -1, 3, 10$.
Look at the screen: does it show $X$, $Y$, $Z$, or a special message?
What do the messages No-Solution and Infinite Sol tell you?`
    ),
    solution: T(
      r`a) Ta ấn liên tiếp dãy các phím: ${K('MODE', '5', '2', '1', '=', '1', '=', '1', '=', '7', '=', '3', '=', '(-)', '2', '=', '2', '=', '5', '=', '4', '=', '(-)', '1', '=', '3', '=', '10', '=', '=')}
Thấy hiện ra trên màn hình dòng chữ “No-Solution”. Tức là hệ phương trình đã cho vô nghiệm.
(Giải thích: cộng phương trình thứ nhất với phương trình thứ hai theo từng vế được $4x - y + 3z = 12$, vế trái trùng với phương trình thứ ba nhưng vế phải là $10 \ne 12$.)
b) Ta ấn liên tiếp dãy các phím: ${K('MODE', '5', '2', '1', '=', '1', '=', '2', '=', '9', '=', '2', '=', '(-)', '1', '=', '3', '=', '9', '=', '5', '=', '2', '=', '9', '=', '36', '=', '=')}
Thấy hiện ra trên màn hình dòng chữ “Infinite Sol”. Tức là hệ phương trình đã cho có vô số nghiệm.`,
      r`a) Press the keys in turn: ${K('MODE', '5', '2', '1', '=', '1', '=', '1', '=', '7', '=', '3', '=', '(-)', '2', '=', '2', '=', '5', '=', '4', '=', '(-)', '1', '=', '3', '=', '10', '=', '=')}
The screen shows “No-Solution”. So the given system has no solution.
(Explanation: adding the first and second equations side by side gives $4x - y + 3z = 12$; its left side equals that of the third equation, but the right side is $10 \ne 12$.)
b) Press the keys in turn: ${K('MODE', '5', '2', '1', '=', '1', '=', '2', '=', '9', '=', '2', '=', '(-)', '1', '=', '3', '=', '9', '=', '5', '=', '2', '=', '9', '=', '36', '=', '=')}
The screen shows “Infinite Sol”. So the given system has infinitely many solutions.`
    ),
  },
  {
    id: 'lt4', page: 13, sectionId: 'muc-3', kind: 'lt', level: 'basic',
    name: T('Luyện tập 4', 'Practice 4'),
    problem: T(
      r`Sử dụng máy tính cầm tay tìm nghiệm của các hệ phương trình trong Ví dụ 3, Ví dụ 4, Ví dụ 5 và Luyện tập 3.`,
      r`Use a handheld calculator to find the solutions of the systems in Example 3, Example 4, Example 5 and Practice 3.`
    ),
    hint: T(
      r`Với mỗi hệ, nhập $a, b, c, d$ của từng phương trình sau ${K('MODE', '5', '2')}.
Ví dụ 3: hàng $1, 1, 1, 2$; hàng $7, 3, 1, 4$; hàng $-5, 7, -2, 5$.
Đối chiếu kết quả máy với lời giải Gauss ở các ví dụ tương ứng.`,
      r`For each system, enter $a, b, c, d$ of every equation after ${K('MODE', '5', '2')}.
Example 3: row $1, 1, 1, 2$; row $7, 3, 1, 4$; row $-5, 7, -2, 5$.
Compare the calculator results with the Gaussian solutions of the corresponding examples.`
    ),
    solution: T(
      r`Ví dụ 3: $X = 0$; $Y = 1$; $Z = 1$, nghiệm $(0; 1; 1)$.
Ví dụ 4: màn hình hiện “No-Solution”, hệ vô nghiệm.
Ví dụ 5: màn hình hiện “Infinite Sol”, hệ có vô số nghiệm.
Luyện tập 3a: $X = \dfrac{25}{37}$; $Y = \dfrac{55}{37}$; $Z = -\dfrac{2}{37}$.
Luyện tập 3b: “No-Solution”, hệ vô nghiệm.
Luyện tập 3c: “Infinite Sol”, hệ có vô số nghiệm.
Các kết quả trùng với cách giải bằng phương pháp Gauss.`,
      r`Example 3: $X = 0$; $Y = 1$; $Z = 1$, solution $(0; 1; 1)$.
Example 4: the screen shows “No-Solution”, the system has no solution.
Example 5: the screen shows “Infinite Sol”, the system has infinitely many solutions.
Practice 3a: $X = \dfrac{25}{37}$; $Y = \dfrac{55}{37}$; $Z = -\dfrac{2}{37}$.
Practice 3b: “No-Solution”, no solution.
Practice 3c: “Infinite Sol”, infinitely many solutions.
These results agree with the Gaussian elimination solutions.`
    ),
  },
  {
    id: 'vdung2', page: 13, sectionId: 'muc-4', kind: 'vdung', level: 'advanced',
    name: T('Vận dụng 2', 'Application 2'),
    problem: T(
      r`Tại một quốc gia, khoảng $400$ loài động vật nằm trong danh sách các loài có nguy cơ tuyệt chủng. Các nhóm động vật có vú, chim và cá chiếm $55\%$ các loài có nguy cơ tuyệt chủng. Nhóm chim chiếm nhiều hơn $0{,}7\%$ so với nhóm cá, nhóm cá chiếm nhiều hơn $1{,}5\%$ so với động vật có vú. Hỏi mỗi nhóm động vật có vú, chim và cá chiếm bao nhiêu phần trăm trong các loài có nguy cơ tuyệt chủng?`,
      r`In a country, about $400$ animal species are on the list of species at risk of extinction. The groups of mammals, birds and fish make up $55\%$ of the endangered species. The bird group is $0.7\%$ more than the fish group, and the fish group is $1.5\%$ more than the mammal group. What percentage of the endangered species does each of the mammal, bird and fish groups make up?`
    ),
    hint: T(
      r`Gọi $x, y, z$ (%) là tỉ lệ nhóm có vú, chim, cá.
Tổng ba nhóm: $x + y + z = 55$.
“Chim nhiều hơn cá $0{,}7$”: $y = z + 0{,}7$. “Cá nhiều hơn có vú $1{,}5$”: $z = x + 1{,}5$.
Số $400$ loài không cần cho việc tính phần trăm.`,
      r`Let $x, y, z$ (%) be the shares of mammals, birds, fish.
Total of the three groups: $x + y + z = 55$.
“Birds are $0.7$ more than fish”: $y = z + 0.7$. “Fish are $1.5$ more than mammals”: $z = x + 1.5$.
The number $400$ is not needed to compute the percentages.`
    ),
    solution: T(
      r`Gọi $x, y, z$ (%) lần lượt là tỉ lệ của nhóm động vật có vú, chim và cá. Ta có $x + y + z = 55$; $y = z + 0{,}7$ hay $y - z = 0{,}7$; $z = x + 1{,}5$ hay $-x + z = 1{,}5$.
Hệ phương trình: ${sv([[1, 1, 1, 55], [0, 1, -1, '0,7'], [-1, 0, 1, '1,5']])}
Cộng phương trình thứ nhất với phương trình thứ ba: ${sv([[1, 1, 1, 55], [0, 1, -1, '0,7'], [0, 1, 2, '56,5']])}
Nhân phương trình thứ hai với $(-1)$ rồi cộng phương trình thứ ba: $3z = 55{,}8$ nên $z = 18{,}6$. Khi đó $y = 19{,}3$ và $x = 17{,}1$.
Vậy nhóm động vật có vú chiếm $17{,}1\%$, nhóm chim chiếm $19{,}3\%$ và nhóm cá chiếm $18{,}6\%$.
(Kiểm tra: $17{,}1 + 19{,}3 + 18{,}6 = 55$.)`,
      r`Let $x, y, z$ (%) be the shares of mammals, birds and fish. We have $x + y + z = 55$; $y = z + 0.7$, i.e. $y - z = 0.7$; $z = x + 1.5$, i.e. $-x + z = 1.5$.
System: ${se([[1, 1, 1, 55], [0, 1, -1, '0,7'], [-1, 0, 1, '1,5']])}
Add the first and third equations: ${se([[1, 1, 1, 55], [0, 1, -1, '0,7'], [0, 1, 2, '56,5']])}
Multiply the second equation by $(-1)$ and add to the third: $3z = 55.8$, so $z = 18.6$. Then $y = 19.3$ and $x = 17.1$.
So mammals make up $17.1\%$, birds $19.3\%$ and fish $18.6\%$.
(Check: $17.1 + 19.3 + 18.6 = 55$.)`
    ),
  },
  {
    id: 'bt-1-1', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'basic',
    name: T('Bài tập 1.1', 'Exercise 1.1'),
    problem: T(
      r`Hệ nào dưới đây là hệ phương trình bậc nhất ba ẩn? Kiểm tra xem bộ ba số $(2; 0; -1)$ có phải là nghiệm của hệ phương trình bậc nhất ba ẩn đó không.
a) ${sv([[1, 0, -2, 4], [2, 1, -1, 5], [-3, 2, 0, -6]])}
b) ${svr(['x - 2y + 3z = 7', '2x - y^2 + z = 2', 'x + 2y = -1'])}`,
      r`Which of the following systems is a linear system in three unknowns? Check whether the triple $(2; 0; -1)$ is a solution of that system.
a) ${se([[1, 0, -2, 4], [2, 1, -1, 5], [-3, 2, 0, -6]])}
b) ${svr(['x - 2y + 3z = 7', '2x - y^2 + z = 2', 'x + 2y = -1'])}`
    ),
    hint: T(
      r`Hệ b) có $y^2$ trong phương trình thứ hai.
Hệ a) có phương trình thiếu ẩn (hệ số bằng $0$) nhưng vẫn bậc nhất.
Thay $x = 2$, $y = 0$, $z = -1$ vào từng phương trình của hệ a).`,
      r`System b) has $y^2$ in the second equation.
System a) has equations missing an unknown (coefficient $0$) but they are still linear.
Substitute $x = 2$, $y = 0$, $z = -1$ into each equation of system a).`
    ),
    solution: T(
      r`Hệ b) không phải hệ bậc nhất vì phương trình thứ hai chứa $y^2$. Hệ a) là hệ phương trình bậc nhất ba ẩn.
Thay $x = 2$; $y = 0$; $z = -1$ vào hệ a): $2 - 2 \cdot (-1) = 4$; $2 \cdot 2 + 0 - (-1) = 5$; $-3 \cdot 2 + 2 \cdot 0 = -6$. Cả ba đẳng thức đều đúng.
Vậy $(2; 0; -1)$ là một nghiệm của hệ a).`,
      r`System b) is not linear because the second equation contains $y^2$. System a) is a linear system in three unknowns.
Substitute $x = 2$; $y = 0$; $z = -1$ into system a): $2 - 2 \cdot (-1) = 4$; $2 \cdot 2 + 0 - (-1) = 5$; $-3 \cdot 2 + 2 \cdot 0 = -6$. All three equalities hold.
So $(2; 0; -1)$ is a solution of system a).`
    ),
  },
  {
    id: 'bt-1-2', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'basic',
    name: T('Bài tập 1.2', 'Exercise 1.2'),
    problem: T(
      r`Giải các hệ phương trình sau:
a) ${sv([[2, -1, -1, 20], [1, 1, 0, -5], [1, 0, 0, 10]])}
b) ${sv([[1, -1, -3, 20], [1, 0, -1, 3], [1, 0, 3, -7]])}`,
      r`Solve the following systems:
a) ${se([[2, -1, -1, 20], [1, 1, 0, -5], [1, 0, 0, 10]])}
b) ${se([[1, -1, -3, 20], [1, 0, -1, 3], [1, 0, 3, -7]])}`
    ),
    hint: T(
      r`a) Phương trình cuối cho ngay $x$; thay vào phương trình thứ hai tìm $y$; rồi tìm $z$ từ phương trình thứ nhất.
b) Hai phương trình sau chỉ chứa $x$ và $z$: trừ vế theo vế để tìm $z$, rồi $x$, cuối cùng tìm $y$.`,
      r`a) The last equation gives $x$ at once; substitute into the second to find $y$; then find $z$ from the first.
b) The last two equations contain only $x$ and $z$: subtract them to find $z$, then $x$, and finally $y$.`
    ),
    solution: T(
      r`a) $x = 10$. Từ $x + y = -5$ có $y = -15$. Từ $2x - y - z = 20$: $20 + 15 - z = 20$ nên $z = 15$. Nghiệm: $(x; y; z) = (10; -15; 15)$.
b) Lấy phương trình thứ ba trừ phương trình thứ hai: $4z = -10$ nên $z = -\dfrac{5}{2}$. Từ $x - z = 3$: $x = \dfrac{1}{2}$. Từ $x - y - 3z = 20$: $\dfrac{1}{2} - y + \dfrac{15}{2} = 20$ nên $y = -12$.
Nghiệm: $(x; y; z) = \left(\dfrac{1}{2}; -12; -\dfrac{5}{2}\right)$.`,
      r`a) $x = 10$. From $x + y = -5$ we get $y = -15$. From $2x - y - z = 20$: $20 + 15 - z = 20$, so $z = 15$. Solution: $(x; y; z) = (10; -15; 15)$.
b) Subtract the second equation from the third: $4z = -10$, so $z = -\dfrac{5}{2}$. From $x - z = 3$: $x = \dfrac{1}{2}$. From $x - y - 3z = 20$: $\dfrac{1}{2} - y + \dfrac{15}{2} = 20$, so $y = -12$.
Solution: $(x; y; z) = \left(\dfrac{1}{2}; -12; -\dfrac{5}{2}\right)$.`
    ),
  },
  {
    id: 'bt-1-3', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.3', 'Exercise 1.3'),
    problem: T(
      r`Giải các hệ phương trình sau bằng phương pháp Gauss (kiểm tra lại kết quả bằng máy tính cầm tay):
a) ${sv([[2, -1, -1, 2], [1, 1, 0, 3], [1, -1, 1, 2]])}
b) ${sv([[3, -1, -1, 2], [1, 2, 1, 5], [-1, 1, 0, 2]])}
c) ${sv([[1, -3, -1, -6], [2, -1, 2, 6], [4, -7, 0, -6]])}
d) ${sv([[1, -3, -1, -6], [2, -1, 2, 6], [4, -7, 0, 3]])}
e) ${sv([[3, -1, -7, 2], [4, -1, 1, 11], [-5, -1, -9, -22]])}
f) ${sv([[2, -3, -4, -2], [5, -1, -2, 3], [7, -4, -6, 1]])}`,
      r`Solve the following systems by Gaussian elimination (check the results with a handheld calculator):
a) ${se([[2, -1, -1, 2], [1, 1, 0, 3], [1, -1, 1, 2]])}
b) ${se([[3, -1, -1, 2], [1, 2, 1, 5], [-1, 1, 0, 2]])}
c) ${se([[1, -3, -1, -6], [2, -1, 2, 6], [4, -7, 0, -6]])}
d) ${se([[1, -3, -1, -6], [2, -1, 2, 6], [4, -7, 0, 3]])}
e) ${se([[3, -1, -7, 2], [4, -1, 1, 11], [-5, -1, -9, -22]])}
f) ${se([[2, -3, -4, -2], [5, -1, -2, 3], [7, -4, -6, 1]])}`
    ),
    hint: T(
      r`Luôn tìm phương trình có hệ số $\pm 1$ của một ẩn để làm phương trình đầu (đổi chỗ nếu cần).
Khử một ẩn ở hai phương trình còn lại, rồi so sánh hai phương trình mới: giống nhau (vô số nghiệm), cùng vế trái khác vế phải (vô nghiệm), hay khác nhau (nghiệm duy nhất).
Hãy thử đoán trước loại nghiệm: ở c), cộng phương trình thứ hai với $2$ lần phương trình thứ nhất thì được gì?`,
      r`Always pick an equation with coefficient $\pm 1$ for some unknown as the first equation (swap if needed).
Eliminate one unknown from the other two equations, then compare the two new equations: identical (infinitely many solutions), same left side but different right sides (no solution), or different (unique solution).
Try to predict the type: in c), what do you get adding the second equation to $2$ times the first?`
    ),
    solution: T(
      r`a) Đổi chỗ phương trình thứ nhất và thứ ba, rồi khử $x$: được $2y - z = 1$ và $y - 3z = -2$. Từ đó $5z = 5$ nên $z = 1$, $y = 1$, $x = 2$. Nghiệm $(2; 1; 1)$.
b) Đổi chỗ phương trình thứ nhất và thứ hai, khử $x$ ở hai phương trình dưới: $-7y - 4z = -13$ và $3y + z = 7$. Nhân phương trình đầu với $3$, phương trình sau với $7$ rồi cộng: $-5z = 10$ nên $z = -2$, $y = 3$, $x = 1$. Nghiệm $(1; 3; -2)$.
c) Nhân phương trình thứ nhất với $(-2)$ rồi cộng phương trình thứ hai: $5y + 4z = 18$. Nhân phương trình thứ nhất với $(-4)$ rồi cộng phương trình thứ ba: $5y + 4z = 18$. Hai phương trình giống nhau nên hệ có vô số nghiệm: $S = \left\{\left(\dfrac{24 - 7z}{5}; \dfrac{18 - 4z}{5}; z\right) \mid z \in \mathbb{R}\right\}$.
d) Làm tương tự câu c): phương trình thứ hai cho $5y + 4z = 18$, phương trình thứ ba cho $5y + 4z = 27$. Trừ hai phương trình ta được $0 = 9$, vô lí. Hệ vô nghiệm.
e) Lấy phương trình thứ hai trừ phương trình thứ nhất: $x + 8z = 9$. Lấy phương trình thứ ba trừ phương trình thứ nhất: $-8x - 2z = -24$. Nhân $x + 8z = 9$ với $8$ rồi cộng: $62z = 48$ nên $z = \dfrac{24}{31}$; $x = 9 - 8z = \dfrac{87}{31}$; từ phương trình thứ nhất $y = 3x - 7z - 2 = 1$. Nghiệm $\left(\dfrac{87}{31}; 1; \dfrac{24}{31}\right)$.
f) Nhân phương trình thứ nhất với $(-5)$, phương trình thứ hai với $2$ rồi cộng: $13y + 16z = 16$. Nhân phương trình thứ nhất với $(-7)$, phương trình thứ ba với $2$ rồi cộng: $13y + 16z = 16$. Hai phương trình giống nhau nên hệ có vô số nghiệm: $S = \left\{\left(\dfrac{11 + 2z}{13}; \dfrac{16 - 16z}{13}; z\right) \mid z \in \mathbb{R}\right\}$.`,
      r`a) Swap the first and third equations, then eliminate $x$: we get $2y - z = 1$ and $y - 3z = -2$. Then $5z = 5$, so $z = 1$, $y = 1$, $x = 2$. Solution $(2; 1; 1)$.
b) Swap the first and second equations and eliminate $x$ from the two lower equations: $-7y - 4z = -13$ and $3y + z = 7$. Multiply the first by $3$ and the second by $7$ and add: $-5z = 10$, so $z = -2$, $y = 3$, $x = 1$. Solution $(1; 3; -2)$.
c) Multiply the first equation by $(-2)$ and add to the second: $5y + 4z = 18$. Multiply the first by $(-4)$ and add to the third: $5y + 4z = 18$. The two equations are identical, so there are infinitely many solutions: $S = \left\{\left(\dfrac{24 - 7z}{5}; \dfrac{18 - 4z}{5}; z\right) \mid z \in \mathbb{R}\right\}$.
d) As in c): the second equation gives $5y + 4z = 18$, the third gives $5y + 4z = 27$. Subtracting gives $0 = 9$, absurd. No solution.
e) Subtract the first equation from the second: $x + 8z = 9$. Subtract the first from the third: $-8x - 2z = -24$. Multiply $x + 8z = 9$ by $8$ and add: $62z = 48$, so $z = \dfrac{24}{31}$; $x = 9 - 8z = \dfrac{87}{31}$; from the first equation $y = 3x - 7z - 2 = 1$. Solution $\left(\dfrac{87}{31}; 1; \dfrac{24}{31}\right)$.
f) Multiply the first equation by $(-5)$ and the second by $2$ and add: $13y + 16z = 16$. Multiply the first by $(-7)$ and the third by $2$ and add: $13y + 16z = 16$. The two equations are identical, so there are infinitely many solutions: $S = \left\{\left(\dfrac{11 + 2z}{13}; \dfrac{16 - 16z}{13}; z\right) \mid z \in \mathbb{R}\right\}$.`
    ),
    teacherNote: 'Sáu câu phủ đủ ba trường hợp: a, b, e nghiệm duy nhất; c, f vô số nghiệm; d vô nghiệm. Gợi ý nhận biết nhanh: ở c, d, f, phương trình thứ ba có thể suy ra từ hai phương trình đầu (c, f) hoặc chỉ khác vế phải (d).',
  },
  {
    id: 'bt-1-4', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'standard',
    name: T('Bài tập 1.4', 'Exercise 1.4'),
    problem: T(
      r`Ba người cùng làm việc cho một công ty với vị trí lần lượt là quản lí kho, quản lí văn phòng và tài xế xe tải. Tổng tiền lương hằng năm của người quản lí kho và người quản lí văn phòng là $164$ triệu đồng, còn của người quản lí kho và tài xế xe tải là $156$ triệu đồng. Mỗi năm, người quản lí kho lĩnh lương nhiều hơn tài xế xe tải $8$ triệu đồng. Hỏi lương hằng năm của mỗi người là bao nhiêu?`,
      r`Three people work for a company as warehouse manager, office manager and truck driver. The total yearly salary of the warehouse manager and the office manager is $164$ million VND, and that of the warehouse manager and the truck driver is $156$ million VND. Each year the warehouse manager earns $8$ million VND more than the truck driver. What is each person’s yearly salary?`
    ),
    hint: T(
      r`Gọi $x, y, z$ (triệu đồng) là lương hằng năm của quản lí kho, quản lí văn phòng, tài xế.
Ba câu cho ba phương trình: $x + y = 164$; $x + z = 156$; $x - z = 8$.
Giải bằng phương pháp Gauss (hoặc thấy ngay $2x = 164$ khi cộng hai phương trình sau).`,
      r`Let $x, y, z$ (million VND) be the yearly salaries of the warehouse manager, office manager and driver.
The three sentences give three equations: $x + y = 164$; $x + z = 156$; $x - z = 8$.
Solve by Gaussian elimination (or notice $2x = 164$ by adding the last two equations).`
    ),
    solution: T(
      r`Gọi $x, y, z$ (triệu đồng) lần lượt là lương hằng năm của quản lí kho, quản lí văn phòng và tài xế xe tải. Ta có hệ: ${sv([[1, 1, 0, 164], [1, 0, 1, 156], [1, 0, -1, 8]])}
Nhân phương trình thứ nhất với $(-1)$ rồi cộng lần lượt với phương trình thứ hai và thứ ba: ${sv([[1, 1, 0, 164], [0, -1, 1, -8], [0, -1, -1, -156]])}
Nhân phương trình thứ hai với $(-1)$ rồi cộng phương trình thứ ba: $-2z = -148$ nên $z = 74$. Từ $-y + z = -8$ có $y = 82$. Từ $x + y = 164$ có $x = 82$.
Vậy quản lí kho lĩnh $82$ triệu đồng, quản lí văn phòng $82$ triệu đồng và tài xế xe tải $74$ triệu đồng mỗi năm.`,
      r`Let $x, y, z$ (million VND) be the yearly salaries of the warehouse manager, office manager and truck driver. We get the system: ${se([[1, 1, 0, 164], [1, 0, 1, 156], [1, 0, -1, 8]])}
Multiply the first equation by $(-1)$ and add to the second and third equations: ${se([[1, 1, 0, 164], [0, -1, 1, -8], [0, -1, -1, -156]])}
Multiply the second equation by $(-1)$ and add to the third: $-2z = -148$, so $z = 74$. From $-y + z = -8$ we get $y = 82$. From $x + y = 164$ we get $x = 82$.
So the warehouse manager earns $82$ million VND, the office manager $82$ million VND and the truck driver $74$ million VND per year.`
    ),
  },
  {
    id: 'bt-1-5', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'advanced',
    name: T('Bài tập 1.5', 'Exercise 1.5'),
    problem: T(
      r`Năm ngoái, người ta có thể mua ba mẫu xe ô tô của ba hãng $X, Y, Z$ với tổng số tiền là $2{,}8$ tỉ đồng. Năm nay, do lạm phát, để mua ba chiếc xe đó cần $3{,}018$ tỉ đồng. Giá xe ô tô của hãng $X$ tăng $8\%$, của hãng $Y$ tăng $5\%$ và của hãng $Z$ tăng $12\%$. Nếu trong năm ngoái giá chiếc xe của hãng $Y$ thấp hơn $200$ triệu đồng so với giá chiếc xe của hãng $X$ thì giá của mỗi chiếc xe trong năm ngoái là bao nhiêu?`,
      r`Last year, three car models of three brands $X, Y, Z$ could be bought for a total of $2.8$ billion VND. This year, because of inflation, buying the same three cars costs $3.018$ billion VND. The price of brand $X$ rose by $8\%$, brand $Y$ by $5\%$ and brand $Z$ by $12\%$. If last year the price of the brand $Y$ car was $200$ million VND lower than that of the brand $X$ car, what was the price of each car last year?`
    ),
    hint: T(
      r`Gọi $x, y, z$ (tỉ đồng) là giá năm ngoái của xe hãng $X, Y, Z$.
Giá năm nay: $1{,}08x$; $1{,}05y$; $1{,}12z$.
$200$ triệu đồng $= 0{,}2$ tỉ đồng; “$Y$ thấp hơn $X$” nghĩa là $x - y = 0{,}2$.
Lập ba phương trình rồi dùng Gauss (hoặc máy tính cầm tay).`,
      r`Let $x, y, z$ (billion VND) be last year’s prices of brands $X, Y, Z$.
This year’s prices: $1.08x$; $1.05y$; $1.12z$.
$200$ million VND $= 0.2$ billion VND; “$Y$ is lower than $X$” means $x - y = 0.2$.
Set up three equations and use Gaussian elimination (or the calculator).`
    ),
    solution: T(
      r`Gọi $x, y, z$ (tỉ đồng) lần lượt là giá năm ngoái của xe hãng $X, Y, Z$. Ta có hệ: ${sv([[1, 1, 1, '2,8'], ['1,08', '1,05', '1,12', '3,018'], [1, -1, 0, '0,2']])}
Nhân phương trình thứ nhất với $(-1{,}08)$ rồi cộng phương trình thứ hai; nhân phương trình thứ nhất với $(-1)$ rồi cộng phương trình thứ ba: ${sv([[1, 1, 1, '2,8'], [0, '-0,03', '0,04', '-0,006'], [0, -2, -1, '-2,6']])}
Nhân phương trình thứ ba với $0{,}03$, phương trình thứ hai với $(-2)$ rồi cộng lại: $-0{,}11z = -0{,}066$ nên $z = 0{,}6$. Từ $2y + z = 2{,}6$ có $y = 1$. Từ phương trình đầu $x = 2{,}8 - 1 - 0{,}6 = 1{,}2$.
Vậy năm ngoái xe hãng $X$ giá $1{,}2$ tỉ đồng, hãng $Y$ giá $1$ tỉ đồng, hãng $Z$ giá $0{,}6$ tỉ đồng.
(Kiểm tra: $1{,}08 \cdot 1{,}2 + 1{,}05 \cdot 1 + 1{,}12 \cdot 0{,}6 = 1{,}296 + 1{,}05 + 0{,}672 = 3{,}018$.)`,
      r`Let $x, y, z$ (billion VND) be last year’s prices of brands $X, Y, Z$. We get the system: ${se([[1, 1, 1, '2,8'], ['1,08', '1,05', '1,12', '3,018'], [1, -1, 0, '0,2']])}
Multiply the first equation by $(-1.08)$ and add to the second; multiply the first by $(-1)$ and add to the third: ${se([[1, 1, 1, '2,8'], [0, '-0,03', '0,04', '-0,006'], [0, -2, -1, '-2,6']])}
Multiply the third equation by $0.03$ and the second by $(-2)$ and add: $-0.11z = -0.066$, so $z = 0.6$. From $2y + z = 2.6$ we get $y = 1$. From the first equation $x = 2.8 - 1 - 0.6 = 1.2$.
So last year the brand $X$ car cost $1.2$ billion VND, brand $Y$ cost $1$ billion VND and brand $Z$ cost $0.6$ billion VND.
(Check: $1.08 \cdot 1.2 + 1.05 \cdot 1 + 1.12 \cdot 0.6 = 1.296 + 1.05 + 0.672 = 3.018$.)`
    ),
  },
  {
    id: 'bt-1-6', page: 14, sectionId: 'bai-tap', kind: 'bt', level: 'advanced',
    name: T('Bài tập 1.6', 'Exercise 1.6'),
    problem: T(
      r`Cho hệ ba phương trình bậc nhất ba ẩn sau
${svr(['a_1x + b_1y + c_1z = d_1', 'a_2x + b_2y + c_2z = d_2', 'a_3x + b_3y + c_3z = d_3'])}
a) Giả sử $(x_0; y_0; z_0)$ và $(x_1; y_1; z_1)$ là hai nghiệm phân biệt của hệ phương trình trên. Chứng minh rằng $\left(\dfrac{x_0 + x_1}{2}; \dfrac{y_0 + y_1}{2}; \dfrac{z_0 + z_1}{2}\right)$ cũng là một nghiệm của hệ.
b) Sử dụng kết quả của câu a) chứng minh rằng, nếu hệ phương trình bậc nhất ba ẩn có hai nghiệm phân biệt thì nó sẽ có vô số nghiệm.`,
      r`Given the following system of three linear equations in three unknowns
${svr(['a_1x + b_1y + c_1z = d_1', 'a_2x + b_2y + c_2z = d_2', 'a_3x + b_3y + c_3z = d_3'])}
a) Suppose $(x_0; y_0; z_0)$ and $(x_1; y_1; z_1)$ are two distinct solutions of the system. Prove that $\left(\dfrac{x_0 + x_1}{2}; \dfrac{y_0 + y_1}{2}; \dfrac{z_0 + z_1}{2}\right)$ is also a solution of the system.
b) Using part a), prove that if a linear system in three unknowns has two distinct solutions, then it has infinitely many solutions.`
    ),
    hint: T(
      r`a) Với mỗi $i = 1, 2, 3$: viết hai đẳng thức $a_ix_0 + b_iy_0 + c_iz_0 = d_i$ và $a_ix_1 + b_iy_1 + c_iz_1 = d_i$, cộng lại rồi chia cho $2$.
b) Từ hai nghiệm $P_0, P_1$, trung điểm $P_2$ của $P_0P_1$ cũng là nghiệm. Hãy lặp lại với $P_0$ và $P_2$, …: được dãy nghiệm đôi một khác nhau.`,
      r`a) For each $i = 1, 2, 3$: write the two equalities $a_ix_0 + b_iy_0 + c_iz_0 = d_i$ and $a_ix_1 + b_iy_1 + c_iz_1 = d_i$, add them and divide by $2$.
b) From two solutions $P_0, P_1$, the midpoint $P_2$ of $P_0P_1$ is also a solution. Repeat with $P_0$ and $P_2$, …: you get a sequence of pairwise distinct solutions.`
    ),
    solution: T(
      r`a) Vì $(x_0; y_0; z_0)$ và $(x_1; y_1; z_1)$ là nghiệm nên với mỗi $i = 1, 2, 3$: $a_ix_0 + b_iy_0 + c_iz_0 = d_i$ và $a_ix_1 + b_iy_1 + c_iz_1 = d_i$.
Cộng hai đẳng thức theo từng vế rồi chia cho $2$: $a_i \cdot \dfrac{x_0 + x_1}{2} + b_i \cdot \dfrac{y_0 + y_1}{2} + c_i \cdot \dfrac{z_0 + z_1}{2} = \dfrac{d_i + d_i}{2} = d_i$.
Điều này đúng với $i = 1, 2, 3$ nên $\left(\dfrac{x_0 + x_1}{2}; \dfrac{y_0 + y_1}{2}; \dfrac{z_0 + z_1}{2}\right)$ cũng là một nghiệm của hệ.
b) Gọi $P_0, P_1$ là hai nghiệm phân biệt. Theo a), trung điểm $P_2$ của $P_0P_1$ là nghiệm; $P_2$ khác $P_0$ vì $P_0 \ne P_1$. Lại áp dụng a) cho $P_0$ và $P_2$ ta được nghiệm $P_3$ là trung điểm $P_0P_2$, khác $P_0$ và $P_2$, …
Cứ tiếp tục như vậy ta được dãy vô hạn các nghiệm đôi một khác nhau (các điểm $P_n$ ngày càng gần $P_0$). Vậy hệ có vô số nghiệm.
(Cách khác: với mọi số thực $t$, bộ ba $(1 - t)P_0 + tP_1$ đều là nghiệm, và các giá trị $t$ khác nhau cho các nghiệm khác nhau.)`,
      r`a) Since $(x_0; y_0; z_0)$ and $(x_1; y_1; z_1)$ are solutions, for each $i = 1, 2, 3$: $a_ix_0 + b_iy_0 + c_iz_0 = d_i$ and $a_ix_1 + b_iy_1 + c_iz_1 = d_i$.
Add the two equalities side by side and divide by $2$: $a_i \cdot \dfrac{x_0 + x_1}{2} + b_i \cdot \dfrac{y_0 + y_1}{2} + c_i \cdot \dfrac{z_0 + z_1}{2} = \dfrac{d_i + d_i}{2} = d_i$.
This holds for $i = 1, 2, 3$, so $\left(\dfrac{x_0 + x_1}{2}; \dfrac{y_0 + y_1}{2}; \dfrac{z_0 + z_1}{2}\right)$ is also a solution of the system.
b) Let $P_0, P_1$ be two distinct solutions. By a), the midpoint $P_2$ of $P_0P_1$ is a solution; $P_2$ differs from $P_0$ because $P_0 \ne P_1$. Applying a) to $P_0$ and $P_2$ gives a solution $P_3$, the midpoint of $P_0P_2$, different from $P_0$ and $P_2$, …
Continuing like this gives an infinite sequence of pairwise distinct solutions (the points $P_n$ get closer and closer to $P_0$). So the system has infinitely many solutions.
(Another way: for every real $t$, the triple $(1 - t)P_0 + tP_1$ is a solution, and different values of $t$ give different solutions.)`
    ),
    teacherNote: 'Kết luận quan trọng: hệ bậc nhất không thể có đúng hai, ba… nghiệm; chỉ có 0, 1 hoặc vô số nghiệm. Giải thích vì sao “Nhận xét” ở trang 10 đầy đủ ba trường hợp.',
  },
];

// ---------------------------------------------------------------------
// 6. LUYỆN TẬP (Tab 4) – 3 phần theo cấu trúc đề mới
//    'nb' = Nhận biết · 'th' = Thông hiểu · 'vd' = Vận dụng
// ---------------------------------------------------------------------
export type Lv = 'nb' | 'th' | 'vd';

export const QUIZ = {
  // PHẦN I – Trắc nghiệm nhiều lựa chọn (6 câu: 3 nhận biết + 3 thông hiểu). correctIndex: 0=A, 1=B, 2=C, 3=D
  multipleChoice: [
    {
      id: 'mcq-1', lv: 'nb' as Lv,
      question: T(r`Phương trình nào dưới đây là phương trình bậc nhất ba ẩn?`, r`Which of the following is a linear equation in three unknowns?`),
      options: [
        T(r`$2x - y + 3z = 5$`, r`$2x - y + 3z = 5$`),
        T(r`$x^2 + y - z = 1$`, r`$x^2 + y - z = 1$`),
        T(r`$xy + z = 2$`, r`$xy + z = 2$`),
        T(r`$\dfrac{1}{x} + y + z = 3$`, r`$\dfrac{1}{x} + y + z = 3$`),
      ],
      correctIndex: 0,
      explanation: T(
        r`Phương trình bậc nhất ba ẩn có dạng $ax + by + cz = d$ ($a, b, c$ không đồng thời bằng $0$). Các phương án còn lại chứa $x^2$, $xy$, $\dfrac{1}{x}$ nên không phải bậc nhất.`,
        r`A linear equation in three unknowns has the form $ax + by + cz = d$ ($a, b, c$ not all $0$). The other options contain $x^2$, $xy$, $\dfrac{1}{x}$, so they are not linear.`
      ),
    },
    {
      id: 'mcq-2', lv: 'nb' as Lv,
      question: T(r`Phép biến đổi nào dưới đây KHÔNG được dùng trong phương pháp Gauss?`, r`Which of the following operations is NOT used in Gaussian elimination?`),
      options: [
        T(r`Nhân hai vế của một phương trình với một số khác $0$`, r`Multiply both sides of an equation by a nonzero number`),
        T(r`Đổi vị trí hai phương trình của hệ`, r`Swap two equations of the system`),
        T(r`Cộng vế theo vế một phương trình (đã nhân với một số khác $0$) với phương trình khác`, r`Add side by side an equation (multiplied by a nonzero number) to another equation`),
        T(r`Nhân hai vế của một phương trình với số $0$`, r`Multiply both sides of an equation by the number $0$`),
      ],
      correctIndex: 3,
      explanation: T(
        r`Ba phép biến đổi Gauss đều dùng số KHÁC $0$. Nhân với $0$ làm mất phương trình nên hệ mới không còn tương đương với hệ ban đầu.`,
        r`All three Gaussian operations use a NONZERO number. Multiplying by $0$ destroys the equation, so the new system is no longer equivalent to the original.`
      ),
    },
    {
      id: 'mcq-3', lv: 'nb' as Lv,
      question: T(
        r`Nghiệm của hệ phương trình dạng tam giác ${sv([[1, 1, 1, 9], [0, 1, -1, -1], [0, 0, 1, 4]])} là:`,
        r`The solution of the triangular system ${se([[1, 1, 1, 9], [0, 1, -1, -1], [0, 0, 1, 4]])} is:`
      ),
      options: [
        T(r`$(4; 3; 2)$`, r`$(4; 3; 2)$`),
        T(r`$(2; 4; 3)$`, r`$(2; 4; 3)$`),
        T(r`$(2; 3; 4)$`, r`$(2; 3; 4)$`),
        T(r`$(3; 2; 4)$`, r`$(3; 2; 4)$`),
      ],
      correctIndex: 2,
      explanation: T(
        r`Từ phương trình cuối $z = 4$. Phương trình thứ hai: $y - 4 = -1$ nên $y = 3$. Phương trình thứ nhất: $x + 3 + 4 = 9$ nên $x = 2$. Nghiệm $(2; 3; 4)$.`,
        r`From the last equation $z = 4$. Second equation: $y - 4 = -1$, so $y = 3$. First equation: $x + 3 + 4 = 9$, so $x = 2$. Solution $(2; 3; 4)$.`
      ),
    },
    {
      id: 'mcq-4', lv: 'th' as Lv,
      question: T(
        r`Cho hệ có hai phương trình đầu là $x + 2y - z = 4$ và $2x - y + 3z = 3$. Nhân hai vế của phương trình thứ nhất với $(-2)$ rồi cộng với phương trình thứ hai theo từng vế, ta được phương trình mới là:`,
        r`A system has first two equations $x + 2y - z = 4$ and $2x - y + 3z = 3$. Multiply both sides of the first equation by $(-2)$ and add it to the second equation side by side. The new equation is:`
      ),
      options: [
        T(r`$-3y + z = -5$`, r`$-3y + z = -5$`),
        T(r`$-5y + 5z = -5$`, r`$-5y + 5z = -5$`),
        T(r`$-5y + 5z = -11$`, r`$-5y + 5z = -11$`),
        T(r`$-4y + 5z = -5$`, r`$-4y + 5z = -5$`),
      ],
      correctIndex: 1,
      explanation: T(
        r`$(-2) \cdot (x + 2y - z = 4)$ cho $-2x - 4y + 2z = -8$. Cộng với $2x - y + 3z = 3$: $-5y + 5z = -5$ (hệ số của $x$ triệt tiêu; $-8 + 3 = -5$).`,
        r`$(-2) \cdot (x + 2y - z = 4)$ gives $-2x - 4y + 2z = -8$. Adding $2x - y + 3z = 3$: $-5y + 5z = -5$ (the $x$ terms cancel; $-8 + 3 = -5$).`
      ),
    },
    {
      id: 'mcq-5', lv: 'th' as Lv,
      question: T(
        r`Sau các phép biến đổi Gauss, một hệ phương trình trở thành ${sv([[1, 1, 1, 3], [0, -1, -3, -1], [0, -1, -3, -5]])} Kết luận nào đúng?`,
        r`After Gaussian operations, a system becomes ${se([[1, 1, 1, 3], [0, -1, -3, -1], [0, -1, -3, -5]])} Which conclusion is correct?`
      ),
      options: [
        T(r`Hệ có nghiệm duy nhất`, r`The system has a unique solution`),
        T(r`Hệ có đúng hai nghiệm`, r`The system has exactly two solutions`),
        T(r`Hệ vô nghiệm`, r`The system has no solution`),
        T(r`Hệ có vô số nghiệm`, r`The system has infinitely many solutions`),
      ],
      correctIndex: 2,
      explanation: T(
        r`Trừ phương trình thứ ba cho phương trình thứ hai: $0 = -4$ (tức $-1 = -5$ khi so sánh hai vế trái giống nhau), điều vô lí. Vậy hệ vô nghiệm.`,
        r`Subtract the second equation from the third: $0 = -4$ (the two left sides are identical but the right sides are $-1$ and $-5$), which is absurd. So the system has no solution.`
      ),
    },
    {
      id: 'mcq-6', lv: 'th' as Lv,
      question: T(
        r`Khi giải một hệ phương trình bậc nhất ba ẩn bằng máy tính cầm tay, màn hình hiện dòng chữ “Infinite Sol”. Điều đó cho biết:`,
        r`When solving a linear system in three unknowns with a handheld calculator, the screen shows “Infinite Sol”. This means:`
      ),
      options: [
        T(r`Hệ có vô số nghiệm`, r`The system has infinitely many solutions`),
        T(r`Hệ vô nghiệm`, r`The system has no solution`),
        T(r`Hệ có nghiệm duy nhất là $(0; 0; 0)$`, r`The system has the unique solution $(0; 0; 0)$`),
        T(r`Người dùng nhập sai hệ số`, r`The user entered the coefficients wrongly`),
      ],
      correctIndex: 0,
      explanation: T(
        r`“Infinite Sol” báo hệ có vô số nghiệm; “No-Solution” báo hệ vô nghiệm; còn khi có nghiệm duy nhất máy hiện $X$, $Y$, $Z$.`,
        r`“Infinite Sol” means infinitely many solutions; “No-Solution” means no solution; with a unique solution the calculator shows $X$, $Y$, $Z$.`
      ),
    },
  ],

  // PHẦN II – Đúng/Sai (2 câu × 4 ý): tf-1 thông hiểu, tf-2 vận dụng
  trueFalse: [
    {
      id: 'tf-1', lv: 'th' as Lv,
      stem: T(
        r`Cho hệ phương trình ${sv([[1, 1, 1, 6], [2, -1, 1, 3], [1, 2, -1, 2]])} Xét tính đúng sai của các khẳng định sau:`,
        r`Given the system ${se([[1, 1, 1, 6], [2, -1, 1, 3], [1, 2, -1, 2]])} Decide whether each statement is true or false:`
      ),
      statements: [
        {
          text: T(r`Bộ ba $(2; 1; 3)$ là một nghiệm của hệ.`, r`The triple $(2; 1; 3)$ is a solution of the system.`), isTrue: false,
          explanation: T(
            r`Thay vào phương trình thứ hai: $2 \cdot 2 - 1 + 3 = 6 \ne 3$. Chỉ cần một phương trình sai là không phải nghiệm.`,
            r`Substitute into the second equation: $2 \cdot 2 - 1 + 3 = 6 \ne 3$. One failing equation is enough to rule it out.`
          ),
        },
        {
          text: T(r`Bộ ba $(1; 2; 3)$ là một nghiệm của hệ.`, r`The triple $(1; 2; 3)$ is a solution of the system.`), isTrue: true,
          explanation: T(
            r`$1 + 2 + 3 = 6$; $2 - 2 + 3 = 3$; $1 + 4 - 3 = 2$. Cả ba phương trình đều đúng.`,
            r`$1 + 2 + 3 = 6$; $2 - 2 + 3 = 3$; $1 + 4 - 3 = 2$. All three equations hold.`
          ),
        },
        {
          text: T(r`Cộng phương trình thứ nhất với phương trình thứ hai theo từng vế, ta được phương trình $3x + 2z = 9$.`, r`Adding the first and second equations side by side gives the equation $3x + 2z = 9$.`), isTrue: true,
          explanation: T(
            r`$(x + y + z) + (2x - y + z) = 3x + 0y + 2z$ và $6 + 3 = 9$: ẩn $y$ bị khử.`,
            r`$(x + y + z) + (2x - y + z) = 3x + 0y + 2z$ and $6 + 3 = 9$: the unknown $y$ is eliminated.`
          ),
        },
        {
          text: T(r`Hệ đã cho có vô số nghiệm.`, r`The given system has infinitely many solutions.`), isTrue: false,
          explanation: T(
            r`Khử $x$: $-3y - z = -9$ và $y - 2z = -4$. Từ đó $-7z = -21$ nên $z = 3$, $y = 2$, $x = 1$: hệ có nghiệm duy nhất $(1; 2; 3)$.`,
            r`Eliminate $x$: $-3y - z = -9$ and $y - 2z = -4$. Then $-7z = -21$, so $z = 3$, $y = 2$, $x = 1$: the system has the unique solution $(1; 2; 3)$.`
          ),
        },
      ],
    },
    {
      id: 'tf-2', lv: 'vd' as Lv,
      stem: T(
        r`Một cửa hàng bán ba loại bánh A, B, C với giá mỗi cái không đổi. Ngày thứ nhất bán $3$ cái A, $2$ cái B, $1$ cái C thu được $80$ nghìn đồng; ngày thứ hai bán $1$ cái A, $3$ cái B, $2$ cái C thu được $95$ nghìn đồng; ngày thứ ba bán $2$ cái A, $1$ cái B, $3$ cái C thu được $95$ nghìn đồng. Gọi $x, y, z$ (nghìn đồng) là giá một cái bánh A, B, C. Xét tính đúng sai của các khẳng định sau:`,
        r`A shop sells three kinds of cake A, B, C at fixed prices. On day one it sold $3$ of A, $2$ of B and $1$ of C for $80$ thousand VND; on day two $1$ of A, $3$ of B and $2$ of C for $95$ thousand VND; on day three $2$ of A, $1$ of B and $3$ of C for $95$ thousand VND. Let $x, y, z$ (thousand VND) be the price of one cake A, B, C. Decide whether each statement is true or false:`
      ),
      statements: [
        {
          text: T(r`Ta lập được hệ $3x + 2y + z = 80$; $x + 3y + 2z = 95$; $2x + y + 3z = 95$.`, r`We can set up the system $3x + 2y + z = 80$; $x + 3y + 2z = 95$; $2x + y + 3z = 95$.`), isTrue: true,
          explanation: T(
            r`Mỗi ngày cho một phương trình: (số cái A)$\cdot x$ + (số cái B)$\cdot y$ + (số cái C)$\cdot z$ = doanh thu.`,
            r`Each day gives one equation: (number of A)$\cdot x$ + (number of B)$\cdot y$ + (number of C)$\cdot z$ = revenue.`
          ),
        },
        {
          text: T(r`Giá một cái bánh B là $20$ nghìn đồng.`, r`The price of one cake B is $20$ thousand VND.`), isTrue: false,
          explanation: T(
            r`Giải hệ được $(x; y; z) = (10; 15; 20)$: giá bánh B là $15$ nghìn đồng ($20$ nghìn là giá bánh C).`,
            r`Solving gives $(x; y; z) = (10; 15; 20)$: cake B costs $15$ thousand VND ($20$ thousand is the price of C).`
          ),
        },
        {
          text: T(r`Mua $2$ cái bánh A và $3$ cái bánh C hết $70$ nghìn đồng.`, r`Buying $2$ cakes A and $3$ cakes C costs $70$ thousand VND.`), isTrue: false,
          explanation: T(
            r`$2 \cdot 10 + 3 \cdot 20 = 80$ nghìn đồng, không phải $70$.`,
            r`$2 \cdot 10 + 3 \cdot 20 = 80$ thousand VND, not $70$.`
          ),
        },
        {
          text: T(r`Tổng giá của một cái mỗi loại bánh A, B, C là $45$ nghìn đồng.`, r`The total price of one cake of each kind A, B, C is $45$ thousand VND.`), isTrue: true,
          explanation: T(
            r`Cộng ba phương trình: $6(x + y + z) = 270$ nên $x + y + z = 45$ (và $10 + 15 + 20 = 45$).`,
            r`Add the three equations: $6(x + y + z) = 270$, so $x + y + z = 45$ (and $10 + 15 + 20 = 45$).`
          ),
        },
      ],
    },
  ],

  // PHẦN III – Trả lời ngắn (4 câu: 2 thông hiểu + 2 vận dụng)
  shortAnswer: [
    {
      id: 'sa-1', lv: 'th' as Lv,
      question: T(
        r`Giải hệ dạng tam giác ${sv([[1, 1, 1, 6], [0, 1, -2, -3], [0, 0, 3, 6]])} Tìm giá trị của $x$.`,
        r`Solve the triangular system ${se([[1, 1, 1, 6], [0, 1, -2, -3], [0, 0, 3, 6]])} Find the value of $x$.`
      ),
      answer: '3', acceptedAnswers: ['3'],
      explanation: T(
        r`Từ $3z = 6$ có $z = 2$. Từ $y - 2z = -3$: $y - 4 = -3$ nên $y = 1$. Từ $x + y + z = 6$: $x = 6 - 1 - 2 = 3$.`,
        r`From $3z = 6$, $z = 2$. From $y - 2z = -3$: $y - 4 = -3$, so $y = 1$. From $x + y + z = 6$: $x = 6 - 1 - 2 = 3$.`
      ),
    },
    {
      id: 'sa-2', lv: 'th' as Lv,
      question: T(
        r`Giải hệ ${sv([[1, -1, 1, 4], [2, 1, -1, 2], [1, 2, 3, 3]])} (nghiệm duy nhất). Tính giá trị của $x + y + z$.`,
        r`Solve the system ${se([[1, -1, 1, 4], [2, 1, -1, 2], [1, 2, 3, 3]])} (unique solution). Find the value of $x + y + z$.`
      ),
      answer: '2', acceptedAnswers: ['2'],
      explanation: T(
        r`Khử $x$: $3y - 3z = -6$ hay $y - z = -2$; và $3y + 2z = -1$. Trừ hai phương trình: $5z = 5$ nên $z = 1$, $y = -1$, $x = 4 + y - z = 2$. Vậy $x + y + z = 2 - 1 + 1 = 2$.`,
        r`Eliminate $x$: $3y - 3z = -6$, i.e. $y - z = -2$; and $3y + 2z = -1$. Subtract: $5z = 5$, so $z = 1$, $y = -1$, $x = 4 + y - z = 2$. Hence $x + y + z = 2 - 1 + 1 = 2$.`
      ),
    },
    {
      id: 'sa-3', lv: 'vd' as Lv,
      question: T(
        r`Một người đầu tư $300$ triệu đồng vào ngân hàng (lãi $5\%$ một năm), trái phiếu (lãi $8\%$ một năm) và cổ phiếu (lãi $12\%$ một năm). Số tiền gửi ngân hàng gấp đôi số tiền mua cổ phiếu và tổng tiền lãi sau một năm là $23$ triệu đồng. Hỏi số tiền (triệu đồng) đầu tư vào trái phiếu là bao nhiêu?`,
        r`A person invests $300$ million VND in a bank ($5\%$ per year), bonds ($8\%$ per year) and stocks ($12\%$ per year). The bank amount is twice the stock amount and the total interest after one year is $23$ million VND. How many million VND are invested in bonds?`
      ),
      answer: '150', acceptedAnswers: ['150'],
      explanation: T(
        r`Gọi $x, y, z$ (triệu đồng) là số tiền vào ngân hàng, trái phiếu, cổ phiếu: $x + y + z = 300$; $x = 2z$; $0{,}05x + 0{,}08y + 0{,}12z = 23$. Thay $x = 2z$, $y = 300 - 3z$ vào phương trình lãi: $24 - 0{,}02z = 23$ nên $z = 50$. Khi đó $x = 100$ và $y = 150$.`,
        r`Let $x, y, z$ (million VND) be the amounts in the bank, bonds, stocks: $x + y + z = 300$; $x = 2z$; $0.05x + 0.08y + 0.12z = 23$. Substituting $x = 2z$, $y = 300 - 3z$ into the interest equation: $24 - 0.02z = 23$, so $z = 50$. Then $x = 100$ and $y = 150$.`
      ),
    },
    {
      id: 'sa-4', lv: 'vd' as Lv,
      question: T(
        r`Một đoàn thuê đúng $10$ xe gồm ba loại: $4$ chỗ, $7$ chỗ và $16$ chỗ (mỗi xe chở đủ số chỗ). Tổng số chỗ ngồi của $10$ xe là $76$. Giá thuê một xe $4$ chỗ, $7$ chỗ, $16$ chỗ lần lượt là $400$; $500$; $1000$ nghìn đồng và tổng tiền thuê là $5600$ nghìn đồng. Hỏi đoàn thuê bao nhiêu xe $7$ chỗ?`,
        r`A group rents exactly $10$ vehicles of three types: $4$-seat, $7$-seat and $16$-seat (each carries a full load). The total number of seats of the $10$ vehicles is $76$. Renting one $4$-seat, $7$-seat, $16$-seat vehicle costs $400$; $500$; $1000$ thousand VND respectively and the total rental is $5600$ thousand VND. How many $7$-seat vehicles does the group rent?`
      ),
      answer: '4', acceptedAnswers: ['4'],
      explanation: T(
        r`Gọi $x, y, z$ là số xe $4$, $7$, $16$ chỗ: $x + y + z = 10$; $4x + 7y + 16z = 76$; $4x + 5y + 10z = 56$ (chia phương trình tiền thuê cho $100$). Khử $x$: $3y + 12z = 36$ và $y + 6z = 16$, tức $y + 4z = 12$ và $y + 6z = 16$. Trừ hai phương trình: $2z = 4$ nên $z = 2$, $y = 4$, $x = 4$. Đoàn thuê $4$ xe $7$ chỗ.`,
        r`Let $x, y, z$ be the numbers of $4$-, $7$-, $16$-seat vehicles: $x + y + z = 10$; $4x + 7y + 16z = 76$; $4x + 5y + 10z = 56$ (the rental equation divided by $100$). Eliminate $x$: $3y + 12z = 36$ and $y + 6z = 16$, i.e. $y + 4z = 12$ and $y + 6z = 16$. Subtract: $2z = 4$, so $z = 2$, $y = 4$, $x = 4$. The group rents $4$ seven-seat vehicles.`
      ),
    },
  ],
};

// ---------------------------------------------------------------------
// 7. NGỮ CẢNH CHO GIA SƯ AI (Tab 5)
// ---------------------------------------------------------------------
export const TUTOR_CONTEXT = {
  scope: T(
    'Toán 10 – Chuyên đề học tập – Kết nối tri thức với cuộc sống – Chuyên đề 1, Bài 1 Hệ phương trình bậc nhất ba ẩn (tr.5–14): khái niệm phương trình và hệ phương trình bậc nhất ba ẩn, nghiệm; hệ dạng tam giác; phương pháp Gauss; ba trường hợp nghiệm (duy nhất, vô nghiệm, vô số nghiệm); tìm nghiệm bằng máy tính cầm tay; lập hệ từ bài toán thực tế.',
    'Grade 10 Mathematics – Study Topics – Knowledge Connects with Life – Topic 1, Lesson 1 Systems of Linear Equations in Three Unknowns (pp.5–14): linear equations and systems in three unknowns and their solutions; triangular systems; Gaussian elimination; the three cases (unique solution, no solution, infinitely many); finding solutions with a handheld calculator; setting up systems from real-life problems.'
  ),
  outOfScopeNote: T(
    'Nếu câu hỏi dùng ma trận, định thức, quy tắc Cramer, hệ bốn ẩn trở lên hoặc hệ phương trình không tuyến tính, hãy nói rõ đó là kiến thức mở rộng ngoài bài này.',
    'If a question needs matrices, determinants, Cramer’s rule, systems with four or more unknowns or non-linear systems, say clearly that it is extension knowledge beyond this lesson.'
  ),
};
