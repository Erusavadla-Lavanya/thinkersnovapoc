import { useState } from 'react';
import { apiRequest } from '../../../utils/api';
import { applyThemeColors } from '../../../theme';

export function useCompanyAdmin(deps: { setSuccess: (v: string) => void; setError: (v: string) => void }) {
  const { setSuccess, setError } = deps;
  const [companyName, setCompanyName] = useState('');
  const [domain, setDomain] = useState('');
  const [theme, setTheme] = useState('blue');
  const [plan, setPlan] = useState('premium');
  const [kpis, setKpis] = useState<any>({
    employeeCount: 0,
    activeTodayCount: 0,
    totalPayrollBudget: 0,
    subscribedModules: '',
  });
  const [modulesMap, setModulesMap] = useState({
    attendance: true,
    leave: true,
    payroll: true,
  });

  const fetchKpis = async () => {
    try {
      const data = await apiRequest('/company/kpis');
      setKpis(data);
      const subs = (data.subscribedModules || '').split(',');
      setModulesMap({
        attendance: subs.includes('attendance'),
        leave: subs.includes('leave'),
        payroll: subs.includes('payroll'),
      });
    } catch (err: any) {
      console.error(err);
    }
  };

  const fetchSettings = async () => {
    try {
      const data = await apiRequest('/company/settings');
      setCompanyName(data.name);
      setDomain(data.domain);
      if (data.themeSettings) {
        try {
          const parsed = JSON.parse(data.themeSettings);
          if (parsed.plan) {
            setPlan(parsed.plan);
          }
          if (parsed.primary === '#10b981') setTheme('emerald');
          else if (parsed.primary === '#6366f1') setTheme('indigo');
          else if (parsed.primary === '#a855f7') setTheme('purple');
          else if (parsed.primary === '#f43f5e') setTheme('rose');
          else setTheme('blue');
        } catch (e) {
          setTheme('blue');
        }
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleToggleModule = async (moduleName: 'attendance' | 'leave' | 'payroll') => {
    if (plan === 'basic' && moduleName === 'payroll' && !modulesMap.payroll) {
      const proceed = confirm(
        "The Payroll Processing module requires a paid subscription. Would you like to subscribe to this module by paying $10/month?"
      );
      if (!proceed) {
        return;
      }
    }

    const updatedMap = {
      ...modulesMap,
      [moduleName]: !modulesMap[moduleName],
    };

    const activeList = Object.entries(updatedMap)
      .filter(([_, active]) => active)
      .map(([name]) => name)
      .join(',');

    try {
      await apiRequest('/company/modules', {
        method: 'PATCH',
        body: JSON.stringify({ modules: activeList }),
      });
      setSuccess(`Module configuration updated successfully!`);
      setModulesMap(updatedMap);
      sessionStorage.setItem('hrms.modules', activeList);
      window.dispatchEvent(new CustomEvent('hrms:modules-updated'));
      fetchKpis();
    } catch (err: any) {
      setError(err.message || 'Failed to toggle module.');
    }
  };

  const handleSaveTheme = async (selectedTheme: string) => {
    setTheme(selectedTheme);
    let primary = '#3b82f6';
    let secondary = '#1e3a8a';
    if (selectedTheme === 'emerald') {
      primary = '#10b981';
      secondary = '#065f46';
    } else if (selectedTheme === 'indigo') {
      primary = '#6366f1';
      secondary = '#3730a3';
    } else if (selectedTheme === 'purple') {
      primary = '#a855f7';
      secondary = '#581c87';
    } else if (selectedTheme === 'rose') {
      primary = '#f43f5e';
      secondary = '#9f1239';
    }

    setError('');
    setSuccess('');
    try {
      await apiRequest('/company/settings/theme', {
        method: 'PATCH',
        body: JSON.stringify({ primary, secondary, fontFamily: 'Inter, sans-serif', logoUrl: '' }),
      });
      setSuccess('Accent color saved successfully!');
      // Repaint the whole portal (all accent shades) right away; employees get it on next load/focus.
      applyThemeColors(primary, secondary);
    } catch (err: any) {
      setError(err.message || 'Failed to save theme.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiRequest('/company/settings', {
        method: 'PATCH',
        body: JSON.stringify({ name: companyName }),
      });
      setSuccess('Company settings saved successfully!');
    } catch (err: any) {
      setError(err.message || 'Failed to update settings.');
    }
  };

  return {
    companyName, setCompanyName, domain, setDomain, theme, setTheme, plan, setPlan,
    kpis, setKpis, modulesMap, setModulesMap,
    fetchKpis, fetchSettings, handleToggleModule, handleSaveTheme, handleSaveSettings,
  };
}
