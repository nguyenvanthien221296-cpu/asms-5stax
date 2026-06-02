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

  // Mock API endpoints for future integration
  async function get(endpoint, params) {
    if (config.mode === 'local') {
      await delay(100);
      // Route to local store
      const parts = endpoint.split('/');
      const collection = parts[1];
      const id = parts[2];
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
      const collection = endpoint.split('/')[1];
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

  // Payroll integration mock
  async function getPayrollData(employeeId, month, year) {
    await delay(200);
    // Mock payroll data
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

  function setConfig(newConfig) {
    Object.assign(config, newConfig);
  }

  function getConfig() {
    return { ...config };
  }

  return { get, post, getPayrollData, setConfig, getConfig };
})();
