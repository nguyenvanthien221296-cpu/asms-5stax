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
        { name: 'Lợi nhuận theo dự án', formula: 'Doanh thu dự án − Chi phí lương phân bổ cho dự án', note: 'Chi phí lương lấy từ bảng Phân bổ chi phí dự án (PCA) của kỳ lương gần nhất — ưu tiên bản "Chính thức", nếu chưa có thì dùng "Dự kiến". Chưa chạy tính lương thì cột này để trống (—).' },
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
        { name: 'Chi phí ước tính (theo KH)', formula: 'Tổng chi phí toàn công ty × (Phí tháng của KH ÷ Σ Phí tháng tất cả KH)', note: 'Đây là cách PHÂN BỔ chi phí chung cho từng khách theo tỉ trọng phí dịch vụ — không phải chi phí thực tế riêng của KH đó.' },
        { name: 'Lợi nhuận (theo KH)', formula: 'Doanh thu đã thu − Chi phí ước tính', note: '' },
        { name: 'Biên LN (theo KH)', formula: 'Lợi nhuận ÷ Doanh thu đã thu × 100%', note: 'Tô màu: ≥20% xanh, 0–20% vàng, âm đỏ.' },
        { name: 'Giờ ước tính / Giờ thực tế', formula: 'Σ estimatedHours / Σ actualHours của các công việc trong kỳ', note: 'Chỉ tính công việc cấp cao nhất (không tính task con).' },
        { name: 'Chênh lệch giờ', formula: 'Giờ thực tế − Giờ ước tính', note: 'Dương (đỏ) = làm vượt giờ dự kiến; Âm (xanh) = nhanh hơn dự kiến.' },
        { name: 'Tiến độ / Hạn của công việc', formula: 'Đúng hạn nếu hoàn thành ≤ hạn; Trễ hạn nếu hoàn thành > hạn; Quá hạn nếu chưa xong & đã quá hạn', note: 'Còn lại là "Đang xử lý".' },
        { name: 'Doanh thu phân bổ cho dự án', formula: 'Doanh thu đã thu của KH × (Giờ công dự án ÷ Tổng giờ công của KH)', note: 'Vì hóa đơn gắn với khách hàng chứ không gắn dự án, nên doanh thu được chia về các dự án theo tỉ lệ giờ công thực tế bỏ ra.' },
        { name: 'Chi phí nhân công (theo dự án)', formula: 'Σ (Giờ thực tế của task × Đơn giá giờ của người phụ trách)', note: 'Đơn giá giờ = Lương cơ bản ÷ 160 giờ/tháng. Nếu nhân viên chưa có lương thì dùng mặc định 150.000đ/giờ.' },
        { name: 'Lợi nhuận dự án', formula: 'Doanh thu phân bổ − Chi phí nhân công', note: 'Bảng sắp xếp dự án lỗ lên đầu để dễ phát hiện. Bảng Lãi/Lỗ dự án tính trên TOÀN BỘ thời gian, không lọc theo kỳ.' },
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
  ],

  render() {
    const s = this._sections;
    return `
      <div class="page-header">
        <div>
          <h2>Hướng dẫn &amp; Cẩm nang</h2>
          <p style="color: var(--color-text-secondary); margin-top: 4px; font-size:0.85rem;">Giải thích công thức và ý nghĩa các chỉ tiêu trong báo cáo</p>
        </div>
      </div>

      <div class="page-content">
        <!-- Mục lục -->
        <div style="background:var(--color-card-bg);border:1px solid var(--color-border);border-radius:10px;padding:16px 18px;margin-bottom:20px;">
          <div style="font-size:0.7rem;font-weight:700;color:var(--color-text-secondary);letter-spacing:0.6px;text-transform:uppercase;margin-bottom:12px;">📚 Mục lục — Các báo cáo</div>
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
            </div>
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
