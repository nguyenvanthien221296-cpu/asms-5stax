/* ========================================
   ASMS - Payroll Calculator
   Tính lương chi tiết cho nhân viên
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.PayrollCalculator = (() => {
  // Tax brackets (Thuế TNCN)
  const TAX_THRESHOLD = 11000000; // Ngưỡng tính thuế
  const TAX_RATE = 0.05; // 5%
  const SOCIAL_INSURANCE_RATE = 0.105; // 10.5% BHXH
  const OT_RATE = 1.5; // Hệ số lương tăng ca (OT)
  const DEFAULT_STANDARD_DAYS = 26; // Ngày công chuẩn mặc định / tháng

  function tsId(employeeId, month, year) {
    return `TS-${year}-${String(month).padStart(2, '0')}-${employeeId}`;
  }

  /**
   * Lấy bảng công của 1 nhân viên trong tháng (hoặc null nếu chưa nhập).
   */
  function getTimesheet(employeeId, month, year) {
    return ASMS.Store.getById('timesheets', tsId(employeeId, month, year));
  }

  /**
   * Lấy ngày công chuẩn của tháng — đọc từ bản ghi bảng công bất kỳ, mặc định 26.
   */
  function getStandardDays(month, year) {
    const any = ASMS.Store.query('timesheets', t => t.month === month && t.year === year)[0];
    return (any && any.standardDays) || DEFAULT_STANDARD_DAYS;
  }

  /**
   * Lưu/cập nhật bảng công 1 nhân viên trong tháng.
   */
  function saveTimesheet(employeeId, month, year, data) {
    const id = tsId(employeeId, month, year);
    const record = {
      id, employeeId, month, year,
      standardDays:    data.standardDays    ?? DEFAULT_STANDARD_DAYS,
      actualDays:      data.actualDays      ?? (data.standardDays ?? DEFAULT_STANDARD_DAYS),
      otHours:         data.otHours         || 0,
      unpaidLeaveDays: data.unpaidLeaveDays || 0,
      adjustment:      data.adjustment      || 0,
      note:            data.note            || ''
    };
    const existing = ASMS.Store.getById('timesheets', id);
    return existing
      ? ASMS.Store.update('timesheets', id, record)
      : ASMS.Store.add('timesheets', record);
  }

  /**
   * Calculate payroll for a single employee for a given month/year
   * @param {string} employeeId - Employee ID
   * @param {number} month - Month (1-12)
   * @param {number} year - Year
   * @returns {object} Payroll breakdown
   */
  function calculatePayroll(employeeId, month, year) {
    const employee = ASMS.Store.getById('employees', employeeId);
    if (!employee) return null;

    // Get employee's salary details
    const salaryDetail = ASMS.Store.getById('employeeSalaryDetails', employee.currentSalaryDetailId);
    if (!salaryDetail) return null;

    const baseSalary = salaryDetail.baseSalary || employee.salary;

    // Calculate components (allowances, bonuses, etc.)
    let totalAllowances = 0;
    let totalDeductions = 0;
    let bonusOrPenalty = 0;

    const componentBreakdown = {};

    if (salaryDetail.components && Array.isArray(salaryDetail.components)) {
      salaryDetail.components.forEach(comp => {
        const salComp = ASMS.Store.getById('salaryComponents', comp.componentId);
        if (salComp) {
          const amount = comp.amount || salComp.defaultValue || 0;
          componentBreakdown[salComp.name] = amount;

          if (salComp.type === 'allowance' || salComp.type === 'overtime' || salComp.type === 'bonus') {
            totalAllowances += amount;
          } else if (salComp.type === 'deduction') {
            totalDeductions += amount;
          } else if (salComp.type === 'penalty') {
            bonusOrPenalty -= amount; // Negative for penalty
          }
        }
      });
    }

    // --- Bảng công (timesheet): chia lương theo ngày công thực tế ---
    const timesheet = getTimesheet(employeeId, month, year);
    const standardDays    = (timesheet && timesheet.standardDays) || getStandardDays(month, year);
    // Mặc định khi chưa có bảng công: trả nguyên tháng (đủ ngày công chuẩn)
    const actualDays      = timesheet ? (timesheet.actualDays ?? standardDays) : standardDays;
    const otHours         = timesheet ? (timesheet.otHours || 0) : 0;
    const unpaidLeaveDays = timesheet ? (timesheet.unpaidLeaveDays || 0) : 0;
    const adjustment      = timesheet ? (timesheet.adjustment || 0) : 0;

    const workRatio = standardDays > 0 ? actualDays / standardDays : 0;

    // Lương cơ bản & phụ cấp chia theo ngày công
    const proratedBase       = Math.round(baseSalary * workRatio);
    const proratedAllowances = Math.round(totalAllowances * workRatio);

    // Lương tăng ca: đơn giá giờ = lương cơ bản / ngày công chuẩn / 8 giờ × hệ số OT
    const hourlyRate = standardDays > 0 ? baseSalary / standardDays / 8 : 0;
    const otPay = Math.round(hourlyRate * otHours * OT_RATE);

    const grossSalary = proratedBase + proratedAllowances + otPay;

    // Calculate BHXH (10.5%) — tính trên lương cơ bản đăng ký
    const socialInsurance = Math.round(baseSalary * SOCIAL_INSURANCE_RATE);

    // Calculate Income Tax (5% trên thu nhập chịu thuế > 11M)
    const taxableIncome = grossSalary - socialInsurance;
    const incomeTax = Math.max(0, Math.round((taxableIncome - TAX_THRESHOLD) * TAX_RATE));

    // Net salary (cộng/trừ thưởng-phạt phát sinh từ bảng công)
    const netSalary = grossSalary - socialInsurance - incomeTax - totalDeductions + bonusOrPenalty + adjustment;

    // Calculate benefits cost
    const employeeBenefits = ASMS.Store.query('employeeBenefits',
      e => e.employeeId === employeeId && e.status === 'active'
    );

    let totalBenefitCost = 0;
    const benefitBreakdown = {};
    employeeBenefits.forEach(empBen => {
      const benefit = ASMS.Store.getById('benefits', empBen.benefitId);
      if (benefit && benefit.isActive) {
        let cost = benefit.costPerMonth;
        if (benefit.costType === 'percentage') {
          cost = (baseSalary * benefit.employerCost) / 100;
        }
        totalBenefitCost += cost;
        benefitBreakdown[benefit.name] = cost;
      }
    });

    return {
      employeeId,
      employeeName: employee.fullName,
      position: employee.position,
      department: employee.department,
      month,
      year,
      baseSalary,
      totalAllowances,
      totalDeductions,
      bonusOrPenalty,
      // Bảng công
      standardDays,
      actualDays,
      otHours,
      unpaidLeaveDays,
      adjustment,
      workRatio,
      proratedBase,
      proratedAllowances,
      otPay,
      hasTimesheet: !!timesheet,
      grossSalary,
      socialInsurance,
      incomeTax,
      netSalary,
      totalBenefitCost,
      componentBreakdown,
      benefitBreakdown,
      calculatedAt: new Date().toISOString()
    };
  }

  /**
   * Calculate payroll summary for all employees for a given month/year
   * @param {number} month - Month
   * @param {number} year - Year
   * @returns {object} Summary statistics
   */
  function calculatePayrollSummary(month, year) {
    const employees = ASMS.Store.getAll('employees');
    const payrolls = employees.map(emp => calculatePayroll(emp.id, month, year)).filter(Boolean);

    if (payrolls.length === 0) {
      return {
        month, year,
        totalEmployees: 0,
        totalBaseSalary: 0,
        totalAllowances: 0,
        totalDeductions: 0,
        totalGrossSalary: 0,
        totalSocialInsurance: 0,
        totalIncomeTax: 0,
        totalNetSalary: 0,
        totalBenefitCost: 0,
        totalProratedBase: 0,
        totalProratedAllowances: 0,
        totalOtPay: 0,
        totalAdjustment: 0
      };
    }

    const summary = {
      month,
      year,
      totalEmployees: payrolls.length,
      totalBaseSalary: 0,
      totalAllowances: 0,
      totalDeductions: 0,
      totalGrossSalary: 0,
      totalSocialInsurance: 0,
      totalIncomeTax: 0,
      totalNetSalary: 0,
      totalBenefitCost: 0,
      totalProratedBase: 0,
      totalProratedAllowances: 0,
      totalOtPay: 0,
      totalAdjustment: 0,
      payrolls: payrolls
    };

    payrolls.forEach(p => {
      summary.totalBaseSalary += p.baseSalary;
      summary.totalAllowances += p.totalAllowances;
      summary.totalDeductions += p.totalDeductions;
      summary.totalGrossSalary += p.grossSalary;
      summary.totalSocialInsurance += p.socialInsurance;
      summary.totalIncomeTax += p.incomeTax;
      summary.totalNetSalary += p.netSalary;
      summary.totalBenefitCost += p.totalBenefitCost;
      summary.totalProratedBase += p.proratedBase;
      summary.totalProratedAllowances += p.proratedAllowances;
      summary.totalOtPay += p.otPay;
      summary.totalAdjustment += p.adjustment;
    });

    // Calculate averages
    summary.avgBaseSalary = Math.round(summary.totalBaseSalary / payrolls.length);
    summary.avgGrossSalary = Math.round(summary.totalGrossSalary / payrolls.length);
    summary.avgNetSalary = Math.round(summary.totalNetSalary / payrolls.length);

    return summary;
  }

  /**
   * Generate payroll report with breakdowns
   * @param {number} month - Month
   * @param {number} year - Year
   * @param {string} breakdown - 'position' or 'department' or 'benefit'
   * @returns {object} Report data
   */
  function generatePayrollReport(month, year, breakdown = 'position') {
    const summary = calculatePayrollSummary(month, year);

    if (breakdown === 'position') {
      return generatePositionBreakdown(summary);
    } else if (breakdown === 'department') {
      return generateDepartmentBreakdown(summary);
    } else if (breakdown === 'benefit') {
      return generateBenefitBreakdown(summary);
    }

    return summary;
  }

  /**
   * Generate breakdown by position
   */
  function generatePositionBreakdown(summary) {
    const byPosition = {};

    summary.payrolls.forEach(p => {
      if (!byPosition[p.position]) {
        byPosition[p.position] = {
          position: p.position,
          count: 0,
          totalBaseSalary: 0,
          totalAllowances: 0,
          totalGrossSalary: 0,
          totalSocialInsurance: 0,
          totalIncomeTax: 0,
          totalNetSalary: 0,
          totalBenefitCost: 0,
          employees: []
        };
      }
      const row = byPosition[p.position];
      row.count++;
      row.totalBaseSalary += p.baseSalary;
      row.totalAllowances += p.totalAllowances;
      row.totalGrossSalary += p.grossSalary;
      row.totalSocialInsurance += p.socialInsurance;
      row.totalIncomeTax += p.incomeTax;
      row.totalNetSalary += p.netSalary;
      row.totalBenefitCost += p.totalBenefitCost;
      row.employees.push({
        id: p.employeeId,
        name: p.employeeName,
        baseSalary: p.baseSalary,
        grossSalary: p.grossSalary,
        netSalary: p.netSalary
      });
      row.avgBaseSalary = Math.round(row.totalBaseSalary / row.count);
      row.avgGrossSalary = Math.round(row.totalGrossSalary / row.count);
      row.avgNetSalary = Math.round(row.totalNetSalary / row.count);
    });

    return {
      month: summary.month,
      year: summary.year,
      breakdown: 'position',
      rows: Object.values(byPosition),
      summary: {
        totalEmployees: summary.totalEmployees,
        totalBaseSalary: summary.totalBaseSalary,
        totalGrossSalary: summary.totalGrossSalary,
        totalSocialInsurance: summary.totalSocialInsurance,
        totalIncomeTax: summary.totalIncomeTax,
        totalNetSalary: summary.totalNetSalary,
        totalBenefitCost: summary.totalBenefitCost
      }
    };
  }

  /**
   * Generate breakdown by department
   */
  function generateDepartmentBreakdown(summary) {
    const byDept = {};

    summary.payrolls.forEach(p => {
      if (!byDept[p.department]) {
        byDept[p.department] = {
          department: p.department,
          count: 0,
          totalBaseSalary: 0,
          totalAllowances: 0,
          totalGrossSalary: 0,
          totalSocialInsurance: 0,
          totalIncomeTax: 0,
          totalNetSalary: 0,
          totalBenefitCost: 0,
          employees: []
        };
      }
      const row = byDept[p.department];
      row.count++;
      row.totalBaseSalary += p.baseSalary;
      row.totalAllowances += p.totalAllowances;
      row.totalGrossSalary += p.grossSalary;
      row.totalSocialInsurance += p.socialInsurance;
      row.totalIncomeTax += p.incomeTax;
      row.totalNetSalary += p.netSalary;
      row.totalBenefitCost += p.totalBenefitCost;
      row.employees.push({
        id: p.employeeId,
        name: p.employeeName,
        position: p.position,
        baseSalary: p.baseSalary,
        grossSalary: p.grossSalary,
        netSalary: p.netSalary
      });
      row.avgBaseSalary = Math.round(row.totalBaseSalary / row.count);
      row.avgGrossSalary = Math.round(row.totalGrossSalary / row.count);
      row.avgNetSalary = Math.round(row.totalNetSalary / row.count);
    });

    return {
      month: summary.month,
      year: summary.year,
      breakdown: 'department',
      rows: Object.values(byDept),
      summary: {
        totalEmployees: summary.totalEmployees,
        totalBaseSalary: summary.totalBaseSalary,
        totalGrossSalary: summary.totalGrossSalary,
        totalSocialInsurance: summary.totalSocialInsurance,
        totalIncomeTax: summary.totalIncomeTax,
        totalNetSalary: summary.totalNetSalary,
        totalBenefitCost: summary.totalBenefitCost
      }
    };
  }

  /**
   * Generate benefits breakdown
   */
  function generateBenefitBreakdown(summary) {
    const benefits = ASMS.Store.getAll('benefits');
    const byBenefit = {};

    benefits.forEach(b => {
      byBenefit[b.id] = {
        benefitId: b.id,
        name: b.name,
        category: b.category,
        costPerMonth: b.costPerMonth,
        totalCost: 0,
        enrolledCount: 0
      };
    });

    summary.payrolls.forEach(p => {
      Object.values(p.benefitBreakdown).forEach((cost, idx) => {
        const benefitKeys = Object.keys(p.benefitBreakdown);
        const benefitNames = benefitKeys;
        // Match benefit by name (simplified)
        benefits.forEach(b => {
          if (p.benefitBreakdown[b.name] !== undefined) {
            if (!byBenefit[b.id]) {
              byBenefit[b.id] = {
                benefitId: b.id,
                name: b.name,
                category: b.category,
                totalCost: 0,
                enrolledCount: 0
              };
            }
            byBenefit[b.id].totalCost += p.benefitBreakdown[b.name];
            byBenefit[b.id].enrolledCount++;
          }
        });
      });
    });

    return {
      month: summary.month,
      year: summary.year,
      breakdown: 'benefit',
      rows: Object.values(byBenefit).filter(b => b.enrolledCount > 0),
      summary: {
        totalEmployees: summary.totalEmployees,
        totalBenefitCost: summary.totalBenefitCost,
        totalEnrollments: summary.payrolls.reduce((sum, p) => sum + Object.keys(p.benefitBreakdown).length, 0)
      }
    };
  }

  /**
   * Save payroll record (for history/audit trail)
   * @param {string} employeeId - Employee ID
   * @param {number} month - Month
   * @param {number} year - Year
   * @returns {object} Saved record
   */
  function savePayrollRecord(employeeId, month, year) {
    const payroll = calculatePayroll(employeeId, month, year);
    if (!payroll) return null;

    const recordId = `PAYROLL-${year}-${String(month).padStart(2, '0')}-${employeeId}`;
    const record = {
      id: recordId,
      month,
      year,
      employeeId,
      baseSalary: payroll.baseSalary,
      allowances: payroll.componentBreakdown,
      deductions: {},
      bonusOrPenalty: payroll.bonusOrPenalty,
      standardDays: payroll.standardDays,
      actualDays: payroll.actualDays,
      otHours: payroll.otHours,
      otPay: payroll.otPay,
      unpaidLeaveDays: payroll.unpaidLeaveDays,
      adjustment: payroll.adjustment,
      proratedBase: payroll.proratedBase,
      proratedAllowances: payroll.proratedAllowances,
      taxes: payroll.incomeTax,
      socialInsurance: payroll.socialInsurance,
      netSalary: payroll.netSalary,
      status: 'calculated',
      paidDate: null
    };

    // Check if already exists
    const existing = ASMS.Store.getById('payrollRecords', recordId);
    if (existing) {
      return ASMS.Store.update('payrollRecords', recordId, record);
    }

    return ASMS.Store.add('payrollRecords', record);
  }

  /**
   * Get payroll history for an employee
   * @param {string} employeeId - Employee ID
   * @returns {array} Payroll records
   */
  function getPayrollHistory(employeeId) {
    return ASMS.Store.query('payrollRecords',
      r => r.employeeId === employeeId
    ).sort((a, b) => {
      const dateA = new Date(a.year, a.month - 1);
      const dateB = new Date(b.year, b.month - 1);
      return dateB - dateA; // Newest first
    });
  }

  /**
   * Allocate total labor cost across projects based on task hours in the month.
   * type = 'estimated' uses estimatedHours; type = 'final' uses actualHours.
   * Result is saved to projectCostAllocations store and returned.
   */
  function allocatePayrollToProjects(month, year, type = 'estimated') {
    const summary = calculatePayrollSummary(month, year);
    if (!summary.payrolls || summary.payrolls.length === 0) return null;

    const monthStart = new Date(year, month - 1, 1);
    const monthEnd   = new Date(year, month, 0);

    function isInMonth(dateStr) {
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return d >= monthStart && d <= monthEnd;
    }

    // Build { employeeId -> { projectId -> hours } } từ task hoặc công đoạn (subtask)
    const empProjectHours = {};
    summary.payrolls.forEach(p => { empProjectHours[p.employeeId] = {}; });

    const allTasks   = ASMS.Store.getAll('tasks');
    const taskById   = Object.fromEntries(allTasks.map(t => [t.id, t]));

    // Các parent task đã có giờ được ghi ở công đoạn — bỏ qua giờ của task cha đó
    const parentIdsWithStepHours = new Set(
      allTasks.filter(t => t.parentId && t.assigneeId && ((t.actualHours || 0) + (t.estimatedHours || 0)) > 0)
        .map(t => t.parentId)
    );

    allTasks
      .filter(t => t.assigneeId && empProjectHours[t.assigneeId] && (
        // Công đoạn có giờ
        (t.parentId && (type === 'final' ? (t.actualHours || t.estimatedHours || 0) : (t.estimatedHours || 0)) > 0) ||
        // Task độc lập (không có công đoạn nào ghi giờ)
        (!t.parentId && !parentIdsWithStepHours.has(t.id))
      ))
      .forEach(task => {
        // Subtask kế thừa projectId từ task cha nếu chưa có
        const projectId = task.projectId || (task.parentId ? taskById[task.parentId]?.projectId : null);
        if (!projectId) return;

        // Subtask không có ngày riêng → dùng ngày của task cha để xác định tháng
        const dateSrc   = (task.startDate || task.dueDate || task.completedDate)
          ? task : (task.parentId ? taskById[task.parentId] : task);
        const active    = isInMonth(dateSrc.startDate) || isInMonth(dateSrc.dueDate) || isInMonth(dateSrc.completedDate);
        if (!active) return;

        const hours = type === 'final'
          ? (task.actualHours || task.estimatedHours || 0)
          : (task.estimatedHours || 0);
        if (hours <= 0) return;

        empProjectHours[task.assigneeId][projectId] =
          (empProjectHours[task.assigneeId][projectId] || 0) + hours;
      });

    // Allocate each employee's cost proportionally across their projects
    const projectMap = {};
    let totalUnallocated = 0;
    const employeeSummary = [];

    summary.payrolls.forEach(p => {
      const empCost   = p.grossSalary + p.totalBenefitCost;
      const projHours = empProjectHours[p.employeeId] || {};
      const totalHrs  = Object.values(projHours).reduce((s, h) => s + h, 0);
      let allocated   = 0;

      if (totalHrs > 0) {
        Object.entries(projHours).forEach(([projectId, hours]) => {
          const cost = Math.round(empCost * (hours / totalHrs));
          if (!projectMap[projectId]) {
            const proj = ASMS.Store.getById('projects', projectId);
            projectMap[projectId] = {
              projectId,
              projectName:  proj?.name || projectId,
              customerId:   proj?.customerId || null,
              amount: 0,
              employeeBreakdown: []
            };
          }
          projectMap[projectId].amount += cost;
          projectMap[projectId].employeeBreakdown.push({
            employeeId: p.employeeId, employeeName: p.employeeName, hours, cost
          });
          allocated += cost;
        });
      }

      totalUnallocated += empCost - allocated;
      employeeSummary.push({
        employeeId: p.employeeId, employeeName: p.employeeName,
        totalCost: empCost, allocatedCost: allocated, unallocatedCost: empCost - allocated
      });
    });

    const totalLaborCost = summary.totalGrossSalary + summary.totalBenefitCost;
    const allocations = Object.values(projectMap).map(a => ({
      ...a,
      percentage: totalLaborCost > 0 ? Math.round((a.amount / totalLaborCost) * 1000) / 10 : 0
    }));

    const recordId = `PCA-${year}-${String(month).padStart(2, '0')}`;
    const record = {
      id: recordId, month, year, type,
      totalLaborCost,
      totalAllocated: totalLaborCost - totalUnallocated,
      totalUnallocated,
      allocations,
      employeeSummary,
      calculatedAt: new Date().toISOString()
    };

    const existing = ASMS.Store.getById('projectCostAllocations', recordId);
    if (existing) {
      ASMS.Store.update('projectCostAllocations', recordId, record);
    } else {
      ASMS.Store.add('projectCostAllocations', record);
    }

    return record;
  }

  /**
   * Get saved cost allocation for a month/year (or null if not yet calculated).
   */
  function getCostAllocation(month, year) {
    const recordId = `PCA-${year}-${String(month).padStart(2, '0')}`;
    return ASMS.Store.getById('projectCostAllocations', recordId);
  }

  return {
    calculatePayroll,
    calculatePayrollSummary,
    generatePayrollReport,
    savePayrollRecord,
    getPayrollHistory,
    allocatePayrollToProjects,
    getCostAllocation,
    getTimesheet,
    getStandardDays,
    saveTimesheet,
    OT_RATE,
    DEFAULT_STANDARD_DAYS
  };
})();
