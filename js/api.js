/* ========================================
   ASMS - API Connector (Mock + Real)
   ======================================== */
window.ASMS = window.ASMS || {};

ASMS.API = (() => {
  // Configuration
  const config = {
    baseUrl: '',
    payrollApiUrl: '',
    apiKey: '',
    mode: 'local' // 'local' or 'remote'
  };

  // Simulated API delay
  function delay(ms = 200) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Helper: Parse endpoint to extract collection and id
  function parseEndpoint(endpoint) {
    const parts = endpoint.split('/').filter(Boolean);
    return { collection: parts[0], id: parts[1] };
  }

  // Mock API endpoints for future integration
  async function get(endpoint, params) {
    if (config.mode === 'local') {
      await delay(100);
      const { collection, id } = parseEndpoint(endpoint);
      if (id) return { success: true, data: ASMS.Store.getById(collection, id) };
      return { success: true, data: ASMS.Store.getAll(collection) };
    }
    // Remote mode - actual API call
    try {
      const url = new URL(endpoint, config.baseUrl);
      if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' }
      });
      return await res.json();
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  async function post(endpoint, data) {
    if (config.mode === 'local') {
      await delay(100);
      const { collection } = parseEndpoint(endpoint);
      return { success: true, data: ASMS.Store.add(collection, data) };
    }
    try {
      const res = await fetch(config.baseUrl + endpoint, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  async function put(endpoint, data) {
    if (config.mode === 'local') {
      await delay(100);
      const { collection, id } = parseEndpoint(endpoint);
      if (!id) return { success: false, error: 'ID required for PUT' };
      return { success: true, data: ASMS.Store.update(collection, id, data) };
    }
    try {
      const res = await fetch(config.baseUrl + endpoint, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  async function delete_(endpoint) {
    if (config.mode === 'local') {
      await delay(100);
      const { collection, id } = parseEndpoint(endpoint);
      if (!id) return { success: false, error: 'ID required for DELETE' };
      return { success: true, deleted: ASMS.Store.remove(collection, id) };
    }
    try {
      const res = await fetch(config.baseUrl + endpoint, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${config.apiKey}`, 'Content-Type': 'application/json' }
      });
      return await res.json();
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // Payroll integration
  async function getPayrollData(employeeId, month, year) {
    await delay(200);
    // Use new payroll calculator if available
    if (window.ASMS.PayrollCalculator && window.ASMS.PayrollCalculator.calculatePayroll) {
      return ASMS.PayrollCalculator.calculatePayroll(employeeId, month, year);
    }

    // Fallback: old mock payroll data
    const employee = ASMS.Store.getById('employees', employeeId);
    if (!employee) return null;
    return {
      employeeId,
      employeeName: employee.fullName,
      month, year,
      baseSalary: employee.salary,
      allowance: 2000000,
      overtime: 0,
      deductions: employee.salary * 0.105, // BHXH 10.5%
      tax: Math.max(0, (employee.salary - 11000000) * 0.05),
      netSalary: employee.salary + 2000000 - employee.salary * 0.105 - Math.max(0, (employee.salary - 11000000) * 0.05)
    };
  }

  // Payroll Summary & Reports
  async function getPayrollSummary(month, year) {
    await delay(200);
    if (window.ASMS.PayrollCalculator && window.ASMS.PayrollCalculator.calculatePayrollSummary) {
      return ASMS.PayrollCalculator.calculatePayrollSummary(month, year);
    }
    return { success: false, error: 'PayrollCalculator not initialized' };
  }

  async function getPayrollReport(month, year, breakdown = 'position') {
    await delay(200);
    if (window.ASMS.PayrollCalculator && window.ASMS.PayrollCalculator.generatePayrollReport) {
      return ASMS.PayrollCalculator.generatePayrollReport(month, year, breakdown);
    }
    return { success: false, error: 'PayrollCalculator not initialized' };
  }

  function setConfig(newConfig) {
    Object.assign(config, newConfig);
  }

  function getConfig() {
    return { ...config };
  }

  return {
    get, post, put, delete: delete_,
    getPayrollData, getPayrollSummary, getPayrollReport,
    setConfig, getConfig
  };
})();
