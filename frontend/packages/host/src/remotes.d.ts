declare module 'auth/App';
declare module 'employees/App';
declare module 'payroll/App';
declare module 'attendance/App';

declare module '*.png' {
  const src: string;
  export default src;
}
