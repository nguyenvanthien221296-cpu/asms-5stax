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

    const grossSalary = baseSalary + totalAllowances;

    // Calculate BHXH (10.5%)
    const socialInsurance = baseSalary * SOCIAL_INSURANCE_RATE;

    // Calculate Income Tax (5% trên lương > 11M)
    const taxableIncome = baseSalary + totalAllowances - socialInsurance;
    const incomeTax = Math.max(0, (taxableIncome - TAX_THRESHOLD) * TAX_RATE);

    // Net salary
    const netSalary = grossSalary - socialInsurance - incomeTax - totalDeductions + bonusOrPenalty;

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
        totalBenefitCost: 0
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

  return {
    calculatePayroll,
    calculatePayrollSummary,
    generatePayrollReport,
    savePayrollRecord,
    getPayrollHistory
  };
})();
