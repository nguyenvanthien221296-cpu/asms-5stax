/* ========================================
   5S Tax - Trang Hướng dẫn / Cẩm nang
   Tài liệu công thức & chỉ tiêu báo cáo
   ======================================== */
window.ASMS = window.ASMS || {};
ASMS.Pages = ASMS.Pages || {};

ASMS.Pages.Guide = {

  // ── Mục lục: mỗi mục = 1 báo cáo, mỗi chỉ tiêu có công thức + giải thích ──
  _sections: [
    {
      id: 'tong-quan',
      icon: 'briefcase', color: '#06b6d4',
      title: 'Tổng quan Kinh doanh',
      desc: 'Bức tranh tài chính – dự án – khách hàng – nhân sự trong một màn hình.',
      metrics: [
        { name: 'Doanh thu đã thu', formula: 'Σ (hóa đơn có trạng thái "Đã thanh toán").Số tiền', note: 'Chỉ cộng các hóa đơn đã thực thu trong kỳ lọc. Hóa đơn chưa thu không tính vào đây.' },
        { name: 'Còn phải thu', formula: 'Σ (hóa đơn CHƯA "Đã thanh toán").Số tiền', note: 'Tổng giá trị các hóa đơn đã xuất nhưng khách chưa trả — chính là công nợ phải thu.' },
        { name: 'Tổng chi phí', formula: 'Σ (các khoản chi).Số tiền', note: 'Tất cả khoản chi phát sinh trong kỳ lọc (lương, vận hành, thuế, khác…).' },
        { name: 'Lợi nhuận gộp', formula: 'Doanh thu đã thu − Tổng chi phí', note: 'Lãi/lỗ trên cơ sở tiền thực thu. Số âm = lỗ (hiển thị đỏ).' },
        { name: 'Biên lợi nhuận (Biên LN)', formula: 'Lợi nhuận gộp ÷ Doanh thu đã thu × 100%', note: 'Cứ 100đ doanh thu thì giữ lại được bao nhiêu đồng lãi. Nếu doanh thu = 0 thì hiển thị 0%.' },
        { name: 'Tỉ lệ thu (Collection rate)', formula: 'Doanh thu đã thu ÷ (Đã thu + Còn phải thu) × 100%', note: 'Phản ánh khả năng thu hồi tiền. 100% = đã thu hết, càng thấp càng nhiều nợ tồn.' },
        { name: 'Doanh thu tháng (MRR)', formula: 'Σ (Phí dịch vụ hàng tháng của tất cả khách hàng)', note: 'Monthly Recurring Revenue — doanh thu định kỳ kỳ vọng mỗi tháng từ các hợp đồng đang hiệu lực.' },
        { name: 'Doanh thu năm (ARR)', formula: 'MRR × 12', note: 'Annual Recurring Revenue — ước tính doanh thu định kỳ cả năm theo MRR hiện tại.' },
        { name: 'Tỉ lệ hoàn thành dự án', formula: 'Số dự án "Hoàn thành" ÷ Tổng dự án × 100%', note: 'Dự án trễ hạn = chưa hoàn thành và đã quá ngày đến hạn (dueDate).' },
        { name: 'Tỉ lệ hoàn thành task', formula: 'Số task "Hoàn thành" ÷ Tổng task × 100%', note: 'Chỉ đếm công việc cấp cao nhất (không tính task con).' },
        { name: 'Lợi nhuận ròng theo dự án', formula: 'Doanh thu dự án − CP Lương (PCA) − CP Chung (overhead)', note: 'CP Lương = phân bổ PCA (gross + phúc lợi) CỘNG DỒN mọi kỳ lương trong khoảng báo cáo (không chỉ 1 tháng). CP Chung = chi phí không-phải-lương hấp thụ theo tỉ lệ lương. Doanh thu chia về TỪNG dự án theo tỉ lệ lương. Mỗi dự án 1 dòng. Chưa chạy tính lương thì chi phí để trống (—).' },
      ]
    },
    {
      id: 'cong-viec',
      icon: 'clipboard-check', color: '#3b82f6',
      title: 'Công việc & Dự án',
      desc: 'Thống kê tiến độ, trạng thái và deadline công việc theo kỳ.',
      note: 'Lọc theo Ngày tạo công việc (createdAt) nằm trong khoảng Từ ngày – Đến ngày.',
      metrics: [
        { name: 'Tổng công việc', formula: 'Đếm số công việc có Ngày tạo trong kỳ lọc', note: 'Bao gồm mọi trạng thái.' },
        { name: 'Hoàn thành', formula: 'Đếm công việc có trạng thái = "Hoàn thành"', note: '' },
        { name: 'Trễ hạn', formula: 'Đếm công việc có trạng thái = "Trễ hạn" (overdue)', note: 'Đây là trạng thái được gán cho công việc, khác với "quá hạn" tính theo ngày.' },
        { name: 'Tiến độ trung bình', formula: 'Σ (Tiến độ % của từng công việc) ÷ Tổng công việc', note: 'Trung bình cộng đơn giản của trường % tiến độ.' },
        { name: 'Phân bổ theo trạng thái', formula: 'Đếm riêng từng nhóm: Chờ xử lý · Đang thực hiện · Chờ duyệt · Hoàn thành · Trễ hạn', note: 'Tổng 5 nhóm bằng Tổng công việc.' },
      ]
    },
    {
      id: 'khach-hang',
      icon: 'building-2', color: '#f85149',
      title: 'Khách hàng',
      desc: 'Doanh thu, lợi nhuận, thời gian xử lý và lãi/lỗ theo từng dự án của khách hàng.',
      note: 'Chỉ tính các khách hàng đang hoạt động (status/contractStatus = active).',
      metrics: [
        { name: 'Doanh thu đã thu (theo KH)', formula: 'Σ (hóa đơn của KH, đã thanh toán).Số tiền', note: '' },
        { name: 'Còn phải thu (theo KH)', formula: 'Σ (hóa đơn của KH, chưa thanh toán).Số tiền', note: '' },
        { name: 'Chi phí (theo KH)', formula: 'Σ (Lương phân bổ PCA + CP chung) của tất cả dự án của KH', note: 'Chi phí THẬT từ PCA (không còn chia theo tỉ trọng phí). Gồm lương phân bổ + chi phí chung (overhead) hấp thụ vào các dự án của khách.' },
        { name: 'Lợi nhuận ròng (theo KH)', formula: 'Doanh thu đã thu − Chi phí (Lương + Chung)', note: '' },
        { name: 'Biên LN (theo KH)', formula: 'Lợi nhuận ÷ Doanh thu đã thu × 100%', note: 'Tô màu: ≥20% xanh, 0–20% vàng, âm đỏ.' },
        { name: 'Giờ ước tính / Giờ thực tế', formula: 'Σ estimatedHours / Σ actualHours của các công việc trong kỳ', note: 'Chỉ tính công việc cấp cao nhất (không tính task con).' },
        { name: 'Chênh lệch giờ', formula: 'Giờ thực tế − Giờ ước tính', note: 'Dương (đỏ) = làm vượt giờ dự kiến; Âm (xanh) = nhanh hơn dự kiến.' },
        { name: 'Tiến độ / Hạn của công việc', formula: 'Đúng hạn nếu hoàn thành ≤ hạn; Trễ hạn nếu hoàn thành > hạn; Quá hạn nếu chưa xong & đã quá hạn', note: 'Còn lại là "Đang xử lý".' },
        { name: 'CP Lương (theo dự án)', formula: 'Σ lương phân bổ (PCA) của dự án — cộng dồn mọi kỳ lương', note: 'PCA: lương gross + phúc lợi chia cho các dự án theo tỉ lệ giờ công tháng. Báo cáo Khách hàng tính TOÀN BỘ thời gian. Cần đã chạy "Tính lương & Phân bổ".' },
        { name: 'CP Chung — overhead (theo dự án)', formula: 'Tổng chi phí KHÔNG phải lương × (CP Lương dự án ÷ Σ CP Lương mọi dự án)', note: 'Chi phí gián tiếp (thuê VP, phần mềm, điện nước…) được HẤP THỤ vào từng dự án theo tỉ lệ chi phí lương. Khoản chi loại "Lương" bị loại để tránh đếm trùng với PCA.' },
        { name: 'Doanh thu phân bổ cho dự án', formula: 'Doanh thu đã thu của KH × (CP Lương dự án ÷ Tổng CP Lương các dự án của KH)', note: 'Vì hóa đơn gắn với khách hàng chứ không gắn dự án, doanh thu được chia về TỪNG dự án theo tỉ lệ chi phí lương (PCA). Nếu KH chưa có dữ liệu PCA thì tạm dồn vào dự án đại diện.' },
        { name: 'Lợi nhuận ròng dự án', formula: 'Doanh thu phân bổ − CP Lương − CP Chung', note: 'Mỗi dự án 1 dòng riêng; bảng sắp xếp lỗ lên đầu để dễ phát hiện. Thống nhất một phương pháp PCA với báo cáo Tổng quan kinh doanh (không còn vênh số).' },
        { name: 'Giờ thực tế theo loại việc × độ phức tạp KH', formula: 'Trung bình actualHours của các việc HOÀN THÀNH, nhóm theo (loại việc × cấp phức tạp KH C1–C4)', note: 'Dữ liệu nền để sau này đặt ĐỊNH MỨC GIỜ CHUẨN sát thực tế. Càng nhiều việc hoàn thành (có nhập giờ thực tế) thì con số càng đáng tin.' },
      ]
    },
    {
      id: 'hieu-suat-tong-the',
      icon: 'award', color: '#a855f7',
      title: 'Hiệu suất Nhân sự Tổng thể',
      desc: 'Xếp hạng nhân sự theo điểm tổng hợp (composite score) và cảnh báo người cần quan tâm.',
      note: 'Lọc theo Ngày tạo công việc; chỉ đếm công việc cấp cao nhất.',
      metrics: [
        { name: 'Tỉ lệ hoàn thành (Done rate)', formula: 'Số task hoàn thành ÷ Số task được giao × 100%', note: '' },
        { name: 'Tỉ lệ đúng hạn (On-time rate)', formula: 'Số task hoàn thành đúng hạn ÷ Số task hoàn thành × 100%', note: 'Đúng hạn = thời điểm cập nhật cuối ≤ hạn chót, hoặc task không có hạn.' },
        { name: 'Hiệu suất giờ (Efficiency)', formula: 'Tổng giờ thực tế ÷ Tổng giờ ước tính × 100%', note: '>120% (đỏ) = vượt giờ kế hoạch nhiều; ~100% (vàng) sát kế hoạch; <100% (xanh) nhanh hơn kế hoạch.' },
        { name: 'Điểm tổng hợp (Score)', formula: 'Done rate × 40% + On-time rate × 35% + Khối lượng × 25%', note: 'Khối lượng = số task được giao so với mức trung bình của đội, giới hạn tối đa 100. Thang điểm 0–100.' },
        { name: 'Xếp loại', formula: '≥80 Xuất sắc · ≥65 Tốt · ≥50 Trung bình · <50 Cần cải thiện', note: 'Dựa trên Điểm tổng hợp.' },
        { name: 'Nhân sự cần quan tâm', formula: 'Có task trễ hạn HOẶC Done rate < 50% HOẶC Score < 50', note: 'Hệ thống tự gắn cờ và liệt kê lý do cụ thể.' },
      ]
    },
    {
      id: 'hieu-suat-nv',
      icon: 'users', color: '#8b5cf6',
      title: 'Hiệu suất Nhân viên',
      desc: 'Năng suất cá nhân: khối lượng, tỉ lệ đúng hạn và giờ công.',
      metrics: [
        { name: 'Tổng CV / Hoàn thành', formula: 'Đếm task có assigneeId = nhân viên / trong đó số task "Hoàn thành"', note: '' },
        { name: 'Đúng hạn (%)', formula: 'Số task hoàn thành đúng hạn ÷ Số task hoàn thành × 100%', note: 'Đúng hạn = Ngày hoàn thành ≤ Hạn chót. Tô màu: ≥80% xanh, 50–80% vàng, <50% đỏ.' },
        { name: 'Tỉ lệ trả lại (%)', formula: 'Số task hoàn thành TỪNG bị trả lại ÷ Số task hoàn thành × 100%', note: 'Mỗi lần người duyệt "Trả lại chỉnh sửa", bộ đếm của task tăng 1. Chỉ số chất lượng — càng thấp càng tốt. Tô màu: ≤10% xanh, ≤30% vàng, cao hơn đỏ. Chỉ tính dữ liệu phát sinh từ khi bật tính năng.' },
        { name: 'Điểm duyệt TB (★)', formula: 'Trung bình điểm chất lượng (1–5 sao) người duyệt chấm khi phê duyệt', note: 'Người duyệt chấm sao lúc "Duyệt & Hoàn thành" (có thể bỏ qua). Tô màu: ≥4 xanh, ≥3 vàng, <3 đỏ. Kèm số lượt đã chấm.' },
        { name: 'Tổng giờ', formula: 'Σ (Giờ thực tế của tất cả task được giao)', note: '' },
        { name: 'TB giờ/task', formula: 'Tổng giờ ÷ Số task hoàn thành', note: 'Giờ công trung bình bỏ ra cho mỗi task đã xong.' },
      ]
    },
    {
      id: 'tai-chinh',
      icon: 'trending-up', color: '#22c55e',
      title: 'Báo cáo Tài chính',
      desc: 'Doanh thu – chi phí – lợi nhuận theo từng tháng trong năm.',
      metrics: [
        { name: 'Doanh thu tháng', formula: 'Σ (hóa đơn đã thanh toán có Ngày thu thuộc tháng đó).Số tiền', note: 'Ghi nhận theo Ngày thanh toán thực tế (paidDate), không theo ngày xuất hóa đơn.' },
        { name: 'Chi phí tháng', formula: 'Σ (khoản chi có Ngày chi thuộc tháng đó).Số tiền', note: '' },
        { name: 'Lợi nhuận tháng', formula: 'Doanh thu tháng − Chi phí tháng', note: 'Số âm hiển thị đỏ.' },
        { name: 'Tổng (cả năm)', formula: 'Σ các tháng', note: 'Dòng TỔNG ở chân bảng cộng dồn toàn bộ 12 tháng.' },
      ]
    },
    {
      id: 'cong-no',
      icon: 'receipt', color: '#f59e0b',
      title: 'Công nợ & Rủi ro',
      desc: 'Phân tích tuổi nợ (aging) và danh sách hóa đơn quá hạn.',
      metrics: [
        { name: 'Hóa đơn chưa thu', formula: 'Các hóa đơn có trạng thái ≠ "Đã thanh toán"', note: '' },
        { name: 'Tổng công nợ', formula: 'Σ (hóa đơn chưa thu).Số tiền', note: '' },
        { name: 'Nợ quá hạn', formula: 'Σ (hóa đơn chưa thu & Hạn thanh toán < hôm nay).Số tiền', note: '' },
        { name: 'Số ngày quá hạn', formula: '(Hôm nay − Hạn thanh toán) tính theo ngày', note: 'Làm tròn xuống. ≤ 0 nghĩa là chưa đến hạn.' },
        { name: 'Phân bổ tuổi nợ (Aging)', formula: 'Chia hóa đơn chưa thu theo số ngày quá hạn: Chưa đến hạn · 1–30 · 31–60 · 61–90 · Trên 90 ngày', note: 'Nợ càng để lâu (nhóm sau) rủi ro mất vốn càng cao.' },
      ]
    },
    {
      id: 'quy-trinh-hoa-don',
      icon: 'file-text', color: '#10b981',
      title: 'Quy trình Hóa đơn & Thu tiền',
      desc: 'Từ danh mục dịch vụ → gán phí khách hàng → xuất hóa đơn → thu tiền & ghi nhận doanh thu.',
      html: `
        <div style="margin-left:44px;display:flex;flex-direction:column;gap:16px;">

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:8px;">🔄 Luồng dữ liệu tổng thể</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              <code style="background:var(--color-bg-tertiary,#f3f4f6);padding:3px 7px;border-radius:5px;">Danh mục dịch vụ</code>
              →
              <code style="background:var(--color-bg-tertiary,#f3f4f6);padding:3px 7px;border-radius:5px;">Phí khách hàng (hợp đồng)</code>
              →
              <code style="background:var(--color-bg-tertiary,#f3f4f6);padding:3px 7px;border-radius:5px;">Hóa đơn (dòng tiền)</code>
              →
              <code style="background:var(--color-bg-tertiary,#f3f4f6);padding:3px 7px;border-radius:5px;">Thu tiền</code>
              →
              <code style="background:#10b98118;color:#10b981;padding:3px 7px;border-radius:5px;font-weight:700;">Doanh thu</code>
              <div style="margin-top:8px;">
                <b>Quan trọng:</b> phí dịch vụ gán cho khách chỉ là <em>thỏa thuận/hợp đồng</em>. Tiền chỉ vào phân hệ Tài chính khi bạn <b>xuất hóa đơn</b> và <b>thu tiền</b>. Doanh thu chỉ ghi nhận khi hóa đơn ở trạng thái <em>Đã thanh toán</em>.
              </div>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">📋 Các bước thực hiện</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead>
                  <tr>
                    <th style="width:8%;">Bước</th>
                    <th style="width:26%;">Thao tác</th>
                    <th style="width:34%;">Ở đâu</th>
                    <th>Kết quả</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>1</strong></td>
                    <td>Tạo danh mục dịch vụ chuẩn</td>
                    <td>Sidebar → <b>Danh mục DV</b> (/services)</td>
                    <td>Thư viện dịch vụ + đơn giá gợi ý dùng chung. Làm 1 lần, sửa khi cần.</td>
                  </tr>
                  <tr>
                    <td><strong>2</strong></td>
                    <td>Gán dịch vụ &amp; đặt phí cho khách</td>
                    <td>Khách hàng → <b>Chỉnh sửa</b> → mục <b>Dịch vụ đăng ký &amp; Phí</b></td>
                    <td>Chọn dịch vụ, đặt giá riêng + loại phí (hàng tháng / 1 lần) cho từng KH. Form tự tính tổng MRR + phí 1 lần.</td>
                  </tr>
                  <tr>
                    <td><strong>3</strong></td>
                    <td>Xuất hóa đơn từ dịch vụ</td>
                    <td>Danh sách KH → icon <b>📄 Xuất hóa đơn</b> &nbsp;HOẶC&nbsp; Chi tiết KH → tab <b>Chi phí</b> → nút <b>Lập hóa đơn từ dịch vụ</b></td>
                    <td>Chọn kỳ + dịch vụ → tạo hóa đơn (mặc định <em>Chờ thanh toán</em>). Phí tháng → HĐ định kỳ; phí 1 lần → HĐ phát sinh.</td>
                  </tr>
                  <tr>
                    <td><strong>4</strong></td>
                    <td>Thu tiền &amp; ghi nhận</td>
                    <td>3 nơi: Danh sách KH → icon <b>💰 Thu tiền</b> (gạch nợ toàn bộ) &nbsp;·&nbsp; <b>Tài chính</b> → Doanh thu → nút <b>Thu tiền</b> từng hóa đơn &nbsp;·&nbsp; <b>Công nợ</b> → Thu tiền</td>
                    <td>Hóa đơn chuyển <em>Đã thanh toán</em>, tạo phiếu thu (payments), công nợ giảm, doanh thu tăng.</td>
                  </tr>
                  <tr>
                    <td><strong>5</strong></td>
                    <td>Theo dõi &amp; đối soát</td>
                    <td><b>Tài chính → Doanh thu</b> (card "Doanh thu theo dịch vụ &amp; loại phí") · <b>Công nợ</b> (nợ còn lại)</td>
                    <td>Bóc tách doanh thu <b>định kỳ</b> vs <b>phát sinh (1 lần)</b> theo từng dịch vụ — đối soát thực thu vs công nợ tồn đọng.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
            <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:12px 14px;">
              <div style="font-weight:700;font-size:0.85rem;margin-bottom:4px;">📅 Phí tháng vs ⚡ Phí 1 lần</div>
              <div style="font-size:0.8rem;color:var(--color-text-secondary);line-height:1.6;">
                <b>Hàng tháng</b>: HĐ định kỳ gắn kỳ <em>MM/YYYY</em> — không cho tạo trùng cùng kỳ. <b>1 lần</b>: HĐ phát sinh, thu một lần (thành lập DN, quyết toán…).
              </div>
            </div>
            <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:12px 14px;">
              <div style="font-weight:700;font-size:0.85rem;margin-bottom:4px;">💵 Thu một phần</div>
              <div style="font-size:0.8rem;color:var(--color-text-secondary);line-height:1.6;">
                Nhập số tiền &lt; tổng → hóa đơn thành <em>Thanh toán 1 phần</em>; phần còn lại vẫn là công nợ. Thu tiếp lần sau cho tới khi đủ.
              </div>
            </div>
            <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:12px 14px;">
              <div style="font-weight:700;font-size:0.85rem;margin-bottom:4px;">🔐 Phân quyền</div>
              <div style="font-size:0.8rem;color:var(--color-text-secondary);line-height:1.6;">
                Nút <b>Xuất hóa đơn</b> &amp; <b>Thu tiền</b> chỉ hiện với người có quyền <em>Sửa Tài chính</em>. Nút "Thu tiền" trên danh sách KH chỉ hiện khi khách đang có công nợ.
              </div>
            </div>
          </div>

        </div>`
    },
    {
      id: 'quy-trinh-cong-ty',
      icon: 'workflow', color: '#3b82f6',
      title: 'Quy trình công ty — Bàn giao công việc',
      desc: 'Chuyển toàn bộ việc đang phụ trách / chờ duyệt và dự án quản lý từ một nhân viên sang người khác.',
      html: `
        <div style="margin-left:44px;display:flex;flex-direction:column;gap:16px;">
          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🤝 Khi nào dùng</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Nhân viên <b>nghỉ việc, nghỉ thai sản, luân chuyển</b> — cần chuyển nhanh toàn bộ công việc sang người khác để không gián đoạn dịch vụ khách hàng. Đây là rủi ro vận hành lớn nhất của kế toán dịch vụ.
            </div>
          </div>
          <div>
            <div style="font-weight:700;margin-bottom:8px;">📋 Các bước</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:26%;">Bước</th><th>Thao tác</th></tr></thead>
                <tbody>
                  <tr><td><b>1. Mở</b></td><td>Sidebar <b>QUẢN LÝ → Quy trình</b> → thẻ <i>"Bàn giao công việc"</i>.</td></tr>
                  <tr><td><b>2. Chọn người</b></td><td>Bàn giao <b>TỪ</b> nhân viên (người đi) <b>→ ĐẾN</b> nhân viên (người nhận).</td></tr>
                  <tr><td><b>3. Xem trước</b></td><td>Hệ thống hiện số việc phụ trách / chờ duyệt / dự án quản lý + bảng việc theo khách hàng (kèm độ phức tạp &amp; ước tải) — chính là <b>tài liệu bàn giao</b>.</td></tr>
                  <tr><td><b>4. Chọn phạm vi</b></td><td>Tích mục cần chuyển: việc đang phụ trách · việc chờ mình duyệt · quyền quản lý dự án.</td></tr>
                  <tr><td><b>5. Thực hiện</b></td><td>Bấm <b>"Thực hiện bàn giao"</b> → xác nhận. Người nhận được <b>thông báo</b>; mỗi việc được ghi <b>lịch sử bàn giao</b>.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <div style="padding:12px 16px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:10px;color:var(--color-warning);font-size:0.83rem;line-height:1.6;">
            <b>⚠️ Lưu ý</b><br>
            • Chỉ chuyển <b>việc chưa hoàn thành</b> — việc đã xong giữ nguyên để bảo toàn lịch sử.<br>
            • Cần quyền <b>chỉnh sửa công việc</b> mới thực hiện được; hành động ghi vào Nhật ký.
          </div>
        </div>`
    },
    {
      id: 'tao-tai-khoan',
      icon: 'user-plus', color: '#2da44e',
      title: 'Tạo tài khoản & cấp quyền',
      desc: 'Các bước tạo tài khoản đăng nhập cho nhân viên mới và cấp quyền sử dụng phần mềm.',
      html: `
        <div style="margin-left:44px;display:flex;flex-direction:column;gap:16px;">

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🧭 Trước khi bắt đầu (làm 1 lần)</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              • Phải đăng nhập bằng tài khoản <b>Quản trị viên (admin)</b> mới thấy mục <i>Quản lý người dùng</i>.<br>
              • Kiểm tra các <b>vị trí (bộ quyền mẫu)</b> đã đúng nhu cầu chưa: Cài đặt → <i>Vị trí &amp; quyền mẫu</i>. Nếu cần, tạo/sửa vị trí <b>trước</b> rồi mới tạo tài khoản — như vậy gán vị trí là nhân viên có ngay quyền chuẩn.
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">👤 Các bước tạo tài khoản cho 1 nhân viên</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:26%;">Bước</th><th>Thao tác</th></tr></thead>
                <tbody>
                  <tr><td><b>1. Mở màn quản lý</b></td><td>Cài đặt → <i>Quản lý người dùng</i> → bấm nút <b>"+ Tạo tài khoản"</b> (góc phải).</td></tr>
                  <tr><td><b>2. Nhập thông tin</b></td><td><b>Họ và tên</b> và <b>Email</b> là bắt buộc — email chính là tên đăng nhập. Số điện thoại tuỳ chọn.</td></tr>
                  <tr><td><b>3. Chọn vị trí</b></td><td>Ô <b>Vai trò</b> = vị trí (bộ quyền mẫu). Mặc định là <i>Nhân viên</i>; đổi sang vị trí phù hợp.</td></tr>
                  <tr><td><b>4. Liên kết hồ sơ NV</b></td><td><i>(Tuỳ chọn)</i> ô <b>Liên kết nhân viên</b> — nối tài khoản với hồ sơ nhân sự để báo cáo &amp; lương khớp đúng người.</td></tr>
                  <tr><td><b>5. Tạo &amp; lấy mật khẩu</b></td><td>Bấm <b>"Tạo tài khoản"</b>. Hệ thống hiện <b>mật khẩu tạm thời</b> — bấm nút <i>copy</i> để sao chép. (Bạn <b>không</b> bị đăng xuất.)</td></tr>
                  <tr><td><b>6. Bàn giao</b></td><td>Gửi <b>email + mật khẩu tạm</b> cho nhân viên qua kênh riêng (chat/điện thoại). Mật khẩu chỉ hiện 1 lần ở bước này.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🔑 Nhân viên đăng nhập lần đầu</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Nhân viên mở phần mềm, đăng nhập bằng <b>email + mật khẩu tạm</b>, rồi vào menu tài khoản (góc trên phải) → <b>"Đổi mật khẩu"</b> để đặt mật khẩu riêng. Quên mật khẩu thì admin bấm <b>"Đặt lại mật khẩu"</b> trong Quản lý người dùng (gửi email đặt lại).
            </div>
          </div>

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🎚️ Tinh chỉnh thêm (tuỳ chọn)</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Sau khi tạo, vào Cài đặt → <i>Quản lý người dùng</i> → <b>Sửa</b> nhân viên để:<br>
              • <b>"Xem &amp; tinh chỉnh quyền…"</b> — thêm/bớt quyền riêng cho người này (ghi đè vị trí).<br>
              • <b>Phạm vi dự án</b> — giới hạn họ chỉ thấy khách hàng &amp; công việc của dự án được giao.<br>
              Chi tiết cơ chế xem mục <b>"Phân quyền &amp; Bảo mật"</b> ngay bên dưới.
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">🛠️ Quản lý tài khoản về sau</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Việc cần làm</th><th>Cách làm</th></tr></thead>
                <tbody>
                  <tr><td><b>Đổi vị trí / quyền</b></td><td>Quản lý người dùng → Sửa → đổi Vị trí hoặc tinh chỉnh quyền.</td></tr>
                  <tr><td><b>Đặt lại mật khẩu</b></td><td>Quản lý người dùng → nút <b>Đặt lại mật khẩu</b> (gửi email đặt lại cho nhân viên).</td></tr>
                  <tr><td><b>Tạm khoá</b> tài khoản</td><td>Nút 🔒 — nhân viên không đăng nhập được nhưng vẫn giữ hồ sơ.</td></tr>
                  <tr><td><b>Xoá hẳn</b> tài khoản</td><td>Nút 🗑 xoá hồ sơ + quyền; cần xoá thêm tài khoản đăng nhập trong <b>Firebase Console → Authentication</b> để khoá triệt để.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style="padding:12px 16px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:10px;color:var(--color-warning);font-size:0.83rem;line-height:1.6;">
            <b>⚠️ Lưu ý</b><br>
            • Mật khẩu tạm chỉ hiện <b>một lần</b> lúc tạo — sao chép &amp; gửi ngay, đừng đóng vội.<br>
            • Quyền mới có hiệu lực <b>sau khi nhân viên đăng nhập lại</b>.<br>
            • Mỗi email là một tài khoản; không tạo trùng email đã có.
          </div>
        </div>`
    },
    {
      id: 'phan-quyen',
      icon: 'shield-check', color: '#a371f7',
      title: 'Phân quyền & Bảo mật',
      desc: 'Phân quyền theo vị trí, tinh chỉnh riêng từng nhân viên, và giới hạn phạm vi dữ liệu (khách hàng/dự án).',
      html: `
        <div style="margin-left:44px;display:flex;flex-direction:column;gap:16px;">

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🧩 Cơ chế 2 tầng</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              <b>Tầng 1 — Vị trí (bộ quyền mẫu):</b> định nghĩa sẵn quyền cho từng vị trí (Quản lý, Nhân viên, Kế toán…). Gán vị trí cho nhân viên là họ có ngay bộ quyền đó. Một người gán được nhiều vị trí → quyền = hợp các vị trí.<br>
              <b>Tầng 2 — Quyền riêng từng người:</b> mở hồ sơ một nhân viên rồi tinh chỉnh thêm/bớt → <b>ghi đè</b> vị trí cho riêng người đó. Hai người cùng vị trí vẫn có thể khác quyền.
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">📋 Quy trình thiết lập</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Bước</th><th>Làm ở đâu</th></tr></thead>
                <tbody>
                  <tr><td><b>1. Tạo / sửa vị trí</b></td><td>Cài đặt → <i>Vị trí &amp; quyền mẫu</i> → bấm ✏️ → tick từng thao tác trên từng đối tượng.</td></tr>
                  <tr><td><b>2. Gán vị trí cho nhân viên</b></td><td>Cài đặt → <i>Quản lý người dùng</i> → Sửa → chọn <b>Vị trí</b>.</td></tr>
                  <tr><td><b>3. Tinh chỉnh riêng (nếu cần)</b></td><td>Cũng trong màn Sửa nhân viên → <b>"Xem &amp; tinh chỉnh quyền…"</b> → đổi rồi Lưu.</td></tr>
                  <tr><td><b>4. Giới hạn phạm vi (nếu cần)</b></td><td>Màn Sửa nhân viên → mục <b>Phạm vi dự án</b>; hoặc màn Dự án → menu → <b>Thành viên dự án</b>.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">⚙️ 7 thao tác trên mỗi đối tượng</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:22%;">Thao tác</th><th>Ý nghĩa</th></tr></thead>
                <tbody>
                  <tr><td><b>Xem</b></td><td>Chỉ đọc dữ liệu của đối tượng.</td></tr>
                  <tr><td><b>Thêm</b></td><td>Tạo bản ghi mới.</td></tr>
                  <tr><td><b>Sửa</b></td><td>Chỉnh sửa bản ghi.</td></tr>
                  <tr><td><b>Xóa</b></td><td>Xóa bản ghi.</td></tr>
                  <tr><td><b>Xuất Excel</b></td><td>Tải dữ liệu ra file Excel.</td></tr>
                  <tr><td><b>Duyệt</b></td><td>Phê duyệt (chỉ áp dụng cho Công việc).</td></tr>
                  <tr><td><b>Cấu hình</b></td><td>Thiết lập nâng cao (vd lương &amp; phúc lợi, danh mục).</td></tr>
                </tbody>
              </table>
              <div style="padding:8px 12px;font-size:0.78rem;color:var(--color-text-tertiary);">Ô <b>·</b> trong ma trận = đối tượng đó không có thao tác này.</div>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">🔒 Dữ liệu khách hàng nhạy cảm (ẩn/hiện riêng)</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:32%;">Mảng dữ liệu</th><th>Gồm gì</th></tr></thead>
                <tbody>
                  <tr><td><b>Mức phí &amp; hợp đồng</b></td><td>Phí hàng tháng, giá trị hợp đồng.</td></tr>
                  <tr><td><b>Số liệu tài chính</b></td><td>Doanh thu / chi phí / lợi nhuận, tab Chi phí, Ngân sách DT, biểu đồ doanh thu.</td></tr>
                  <tr><td><b>Thông tin liên hệ</b></td><td>Người liên hệ, email, điện thoại, liên hệ phụ.</td></tr>
                </tbody>
              </table>
              <div style="padding:8px 12px;font-size:0.78rem;color:var(--color-text-tertiary);">Bỏ tick mảng nào = vị trí/nhân viên đó không thấy mảng dữ liệu đó (ở danh sách, chi tiết và xuất Excel).</div>
            </div>
          </div>

          <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">📁 Phạm vi dự án (giới hạn theo dữ liệu)</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Bật <b>"Giới hạn theo dự án được giao"</b> trong hồ sơ nhân viên → người đó chỉ thấy <b>khách hàng &amp; công việc của các dự án được giao</b> (dự án con tự kế thừa dự án cha). Mỗi dự án chọn 1 trong 2 chế độ:<br>
              • <b>Toàn bộ việc</b> — thấy mọi công việc trong dự án.<br>
              • <b>Chỉ việc của mình</b> — chỉ thấy công việc được giao cho họ.<br>
              Gán được từ <b>cả 2 phía</b>: hồ sơ nhân viên, hoặc màn dự án (menu → "Thành viên dự án").
            </div>
          </div>

          <div style="padding:12px 16px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:10px;color:var(--color-warning);font-size:0.83rem;line-height:1.6;">
            <b>⚠️ Lưu ý quan trọng</b><br>
            • Vị trí <b>Quản trị viên</b> luôn toàn quyền — không chỉnh hay xóa được.<br>
            • Mọi thay đổi quyền chỉ có hiệu lực <b>sau khi nhân viên đăng nhập lại</b>.<br>
            • Quyền có hiệu lực ở cả giao diện lẫn cơ sở dữ liệu (theo phân hệ); việc ẩn dữ liệu phí/phạm vi áp dụng ở giao diện.
          </div>
        </div>`
    },
    {
      id: 'quan-tri-hieu-suat',
      icon: 'gauge', color: '#0ea5e9',
      title: 'Quản trị hiệu suất & chất lượng',
      desc: 'Phân hạng độ phức tạp khách hàng, chấm điểm chất lượng khi duyệt, đếm số lần trả lại, cảnh báo leo thang, và bảng cân tải công việc.',
      html: `
        <div style="margin-left:44px;display:flex;flex-direction:column;gap:16px;">

          <div style="background:var(--color-info-bg,var(--color-card-bg));border:1px solid var(--color-border);border-radius:10px;padding:14px 16px;">
            <div style="font-weight:700;margin-bottom:6px;">🎯 Mục tiêu</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Bốn công cụ giúp đo lường &amp; điều phối hiệu suất phù hợp đặc thù kế toán dịch vụ (việc lặp theo chu kỳ, dồn cục mùa hạn nộp, chất lượng phụ thuộc con người). Số liệu <b>tích lũy dần từ khi bật</b> — càng dùng đều, báo cáo càng chính xác.
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">① Phân hạng độ phức tạp khách hàng (4 cấp)</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Nội dung</th><th>Mô tả</th></tr></thead>
                <tbody>
                  <tr><td><b>Làm ở đâu</b></td><td>Khách hàng → Thêm/Sửa → mục <i>"📊 Độ phức tạp &amp; phần hành"</i>.</td></tr>
                  <tr><td><b>4 cấp độ</b></td><td><b>C1</b> Đơn giản · <b>C2</b> Trung bình · <b>C3</b> Phức tạp · <b>C4</b> Rất phức tạp. Hiện badge màu ở cột "Độ PT" của bảng khách hàng (bấm để sắp xếp).</td></tr>
                  <tr><td><b>Phần hành</b></td><td>Tích các phần hành có phát sinh (hóa đơn vào/ra, ngân hàng, kho/giá thành, lương BHXH, XNK, TSCĐ, khác) và ghi khối lượng (VD "~200 ct/tháng").</td></tr>
                  <tr><td><b>Dùng để</b></td><td>Làm trọng số khi cân tải công việc; làm tài liệu bàn giao khi đổi người phụ trách.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">② Chấm điểm chất lượng khi duyệt (1–5 sao)</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Nội dung</th><th>Mô tả</th></tr></thead>
                <tbody>
                  <tr><td><b>Khi nào</b></td><td>Lúc người duyệt bấm <b>"Duyệt &amp; Hoàn thành"</b> một việc đang chờ duyệt (từ vòng tròn trạng thái, kéo Kanban, hay nút duyệt trong bảng chi tiết).</td></tr>
                  <tr><td><b>Thang điểm</b></td><td>★1 Kém · ★2 Cần cải thiện · ★3 Đạt · ★4 Tốt · ★5 Xuất sắc. <b>Có thể bỏ qua</b> nếu không muốn chấm.</td></tr>
                  <tr><td><b>Xem ở đâu</b></td><td>Báo cáo hiệu suất → cột <b>"Điểm duyệt TB ★"</b> theo từng nhân viên + thẻ KPI tổng đội.</td></tr>
                  <tr><td><b>Khuyến nghị</b></td><td>Nhắc người duyệt chấm sao đều tay — dữ liệu mới đủ để dùng trong họp đánh giá.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">③ Tỉ lệ bị trả lại (rework)</div>
            <div style="font-size:0.84rem;color:var(--color-text-secondary);line-height:1.7;">
              Mỗi lần một việc bị <b>trả lại chỉnh sửa</b> (Chờ duyệt → Đang làm), hệ thống tự tăng bộ đếm của việc đó. Báo cáo hiệu suất hiển thị <b>"Tỉ lệ trả lại %"</b> = số việc hoàn thành từng bị trả lại ÷ tổng việc hoàn thành. Đây là chỉ số chất lượng quan trọng của nghề — sai sót hồ sơ là rủi ro trực tiếp với khách. Càng thấp càng tốt.
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">④ Cảnh báo leo thang (cho người duyệt / quản lý)</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Nội dung</th><th>Mô tả</th></tr></thead>
                <tbody>
                  <tr><td><b>Ai nhận</b></td><td>Người <b>duyệt</b> công việc (nếu việc không có người duyệt thì <b>quản lý dự án</b>) — báo về việc của <i>người khác</i>.</td></tr>
                  <tr><td><b>Khi nào báo</b></td><td>(a) Việc <b>quá hạn</b> mà chưa xong → nhắc lại mỗi ngày; (b) còn <b>≤ N ngày</b> tới hạn mà việc vẫn <b>chưa được đẩy duyệt</b>.</td></tr>
                  <tr><td><b>Chỉnh ngưỡng</b></td><td>Chuông thông báo (góc trên) → <i>Tùy chọn</i> → ô <b>"Leo thang việc tôi duyệt"</b> (mặc định 1 ngày, đặt 0–30). Bật/tắt in-app &amp; email riêng như các loại khác.</td></tr>
                  <tr><td><b>Ý nghĩa</b></td><td>Trễ hạn thuế = phạt tiền thật của khách. Cảnh báo sớm để quản lý can thiệp <b>trước khi</b> trễ.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <div style="font-weight:700;margin-bottom:8px;">⑤ Bảng cân tải công việc (capacity)</div>
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead><tr><th style="width:30%;">Nội dung</th><th>Mô tả</th></tr></thead>
                <tbody>
                  <tr><td><b>Ở đâu</b></td><td>Quản lý công việc → thanh bên trái mục <b>PHÂN TÍCH</b> → <i>"Cân tải công việc"</i>.</td></tr>
                  <tr><td><b>Hiển thị</b></td><td>Ma trận <b>nhân viên × tuần</b>: khối lượng việc chưa xong xếp theo hạn chót — cột <i>Quá hạn · 6 tuần tới · Sau đó · Chưa hạn · Tổng</i>.</td></tr>
                  <tr><td><b>Trọng số 1 việc</b></td><td>Ưu tiên <i>giờ ước tính</i>; nếu chưa nhập → suy theo cấp phức tạp KH (C1≈2h · C2≈4h · C3≈8h · C4≈16h); vẫn chưa có → tạm 3h.</td></tr>
                  <tr><td><b>Màu ô</b></td><td>So với <b>năng lực/tuần</b> (mặc định 40h, chỉnh trực tiếp trên màn): xanh &lt;80% · cam 80–100% · đỏ quá tải &gt;100%.</td></tr>
                  <tr><td><b>Dùng để</b></td><td>Nhìn ra ai sắp quá tải tuần tới để <b>san việc trước khi trễ hạn</b> — nhất là cao điểm cuối tháng/quý &amp; mùa BCTC.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <div style="padding:12px 16px;background:var(--color-warning-bg);border:1px solid var(--color-warning);border-radius:10px;color:var(--color-warning);font-size:0.83rem;line-height:1.6;">
            <b>⚠️ Lưu ý</b><br>
            • Các chỉ số chất lượng (điểm duyệt, tỉ lệ trả lại) chỉ tính <b>dữ liệu phát sinh từ khi bật tính năng</b> — việc cũ không có.<br>
            • Cân tải càng chính xác khi <b>giờ ước tính</b> &amp; <b>phân hạng khách hàng</b> được nhập đầy đủ.<br>
            • <b>Định mức giờ chuẩn</b> theo loại công việc sẽ xây sau, khi đã tích lũy đủ giờ thực tế (actualHours) để đặt mức sát thực tế thay vì áp đặt.
          </div>
        </div>`
    },
  ],

  render() {
    const s = this._sections;
    return `
      <div class="page-header">
        <div>
          <h2>Hướng dẫn &amp; Cẩm nang</h2>
          <p style="color: var(--color-text-secondary); margin-top: 4px; font-size:0.85rem;">Giải thích công thức báo cáo và hướng dẫn phân quyền hệ thống</p>
        </div>
      </div>

      <div class="page-content">
        <!-- Mục lục -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;margin-bottom:20px;">
          <div style="font-size:0.7rem;font-weight:700;color:var(--color-text-secondary);letter-spacing:0.6px;text-transform:uppercase;margin-bottom:12px;">📚 Mục lục — Báo cáo &amp; Hướng dẫn</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${s.map(sec => `
              <a href="#/guide" data-guide-jump="${sec.id}" style="display:flex;align-items:center;gap:8px;padding:7px 12px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);text-decoration:none;cursor:pointer;transition:all 0.15s;">
                <span style="width:24px;height:24px;border-radius:6px;background:${sec.color}18;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                  <i data-lucide="${sec.icon}" style="width:13px;height:13px;color:${sec.color};"></i>
                </span>
                <span style="font-size:0.82rem;font-weight:600;color:var(--color-text);">${sec.title}</span>
              </a>`).join('')}
          </div>
        </div>

        <!-- Ghi chú chung -->
        <div style="background:var(--color-accent-bg, #3b82f611);border:1px solid var(--color-accent, #3b82f6)33;border-radius:10px;padding:14px 18px;margin-bottom:24px;font-size:0.85rem;color:var(--color-text-secondary);line-height:1.6;">
          <strong style="color:var(--color-text);">ℹ️ Quy ước chung trong báo cáo:</strong><br>
          • <strong>Doanh thu</strong> được ghi nhận khi hóa đơn ở trạng thái <em>Đã thanh toán</em> (thực thu), trừ chỉ tiêu MRR/ARR tính theo phí hợp đồng.<br>
          • <strong>Σ</strong> nghĩa là "tổng cộng". <strong>Biên LN</strong> = Biên lợi nhuận (%).<br>
          • Hầu hết báo cáo lọc theo khoảng <em>Từ ngày – Đến ngày</em>; riêng bảng <em>Lãi/Lỗ theo dự án</em> tính trên toàn bộ thời gian.<br>
          • <strong>Đơn giá giờ nhân công</strong> = Lương cơ bản ÷ 160 giờ/tháng (mặc định 150.000đ/giờ nếu chưa có lương).
        </div>

        <!-- Các mục chi tiết -->
        ${s.map(sec => `
          <section id="guide-${sec.id}" style="margin-bottom:28px;scroll-margin-top:80px;">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
              <span style="width:34px;height:34px;border-radius:8px;background:${sec.color}18;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <i data-lucide="${sec.icon}" style="width:18px;height:18px;color:${sec.color};"></i>
              </span>
              <h3 style="margin:0;font-size:1.05rem;">${sec.title}</h3>
            </div>
            <p style="color:var(--color-text-secondary);font-size:0.84rem;margin:0 0 4px 44px;">${sec.desc}</p>
            ${sec.note ? `<p style="color:var(--color-text-tertiary);font-size:0.78rem;margin:0 0 12px 44px;font-style:italic;">⚙️ ${sec.note}</p>` : '<div style="height:8px;"></div>'}

            ${sec.html ? sec.html : `
            <div class="table-container" style="border:1px solid var(--color-border);border-radius:10px;overflow:hidden;">
              <table class="data-table" style="font-size:0.84rem;">
                <thead>
                  <tr>
                    <th style="width:24%;">Chỉ tiêu</th>
                    <th style="width:38%;">Công thức</th>
                    <th>Giải thích</th>
                  </tr>
                </thead>
                <tbody>
                  ${sec.metrics.map(m => `
                    <tr>
                      <td><strong>${m.name}</strong></td>
                      <td><code style="font-size:0.8rem;background:var(--color-bg-tertiary, #f3f4f6);padding:3px 7px;border-radius:5px;display:inline-block;line-height:1.5;color:var(--color-text);">${m.formula}</code></td>
                      <td style="color:var(--color-text-secondary);line-height:1.55;">${m.note || '—'}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>`}
          </section>`).join('')}

        <div style="text-align:center;color:var(--color-text-tertiary);font-size:0.78rem;padding:12px 0 8px;">
          Cập nhật theo logic báo cáo hiện hành · 5S Tax
        </div>
      </div>
    `;
  },

  init() {
    // Cuộn mượt khi bấm mục lục
    document.querySelectorAll('[data-guide-jump]').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const el = document.getElementById('guide-' + a.dataset.guideJump);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    if (window.lucide) lucide.createIcons();
  },

  destroy() {}
};
