import { Mail, Phone } from 'lucide-react';
import type { Field, FieldGroup } from './FieldGrid';
import type { Person } from './types';
import { fullName } from './types';

const CONTACT: Field[] = [
  { key: 'email', label: 'Company email', locked: true, icon: Mail, iconTone: 'bg-blue-50 text-blue-600' },
  { key: 'personalEmail', label: 'Personal email', type: 'email', icon: Mail, iconTone: 'bg-emerald-50 text-emerald-600' },
  { key: 'phone', label: 'Contact number', type: 'tel', icon: Phone, iconTone: 'bg-violet-50 text-violet-600' },
  { key: 'alternatePhone', label: 'Alternate number', type: 'tel', icon: Phone, iconTone: 'bg-violet-50 text-violet-600' },
];

export const adminPersonalGroups: FieldGroup[] = [
  {
    title: 'Identity',
    layout: 'boxes',
    fields: [
      { key: 'fullName', label: 'Full name' },
      { key: 'jobTitle', label: 'Job title' },
      { key: 'roleLabel', label: 'Role', locked: true },
    ],
  },
  { title: 'Contact information', layout: 'rows', fields: CONTACT },
];

/** `hr` is true when a company admin edits the employee; the employee sees those fields as read-only. */
export const employeePersonalGroups = (hr: boolean): FieldGroup[] => [
  {
    title: 'HR-managed fields',
    layout: 'boxes',
    fields: [
      { key: 'name', label: 'Full name', locked: true },
      { key: 'employeeCode', label: 'Employee ID', locked: true, mono: true },
      { key: 'dateOfBirth', label: 'Date of birth', type: 'date', shortDate: true, locked: !hr },
      { key: 'gender', label: 'Gender', type: 'select', options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'], locked: !hr },
      { key: 'nationality', label: 'Nationality', locked: !hr },
      { key: 'email', label: 'Company email', locked: true },
    ],
  },
  {
    title: 'Personal details',
    layout: 'boxes',
    fields: [
      { key: 'bloodGroup', label: 'Blood group', type: 'select', options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
      { key: 'maritalStatus', label: 'Marital status', type: 'select', options: ['Single', 'Married', 'Divorced', 'Widowed', 'Prefer not to say'] },
      { key: 'tshirtSize', label: 'T-shirt size', type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
    ],
  },
  { title: 'Contact information', layout: 'rows', fields: CONTACT },
];

export const employmentGroups = (hr: boolean, colleagues: Person[]): FieldGroup[] => [
  {
    fields: [
      { key: 'employeeCode', label: 'Employee ID', locked: true },
      { key: 'department', label: 'Department', locked: !hr },
      { key: 'designation', label: 'Designation', locked: !hr },
      { key: 'joinedAt', label: 'Joining date', type: 'date', required: true, locked: !hr },
      { key: 'employmentType', label: 'Employment type', type: 'select', options: ['Full-time', 'Part-time', 'Contract', 'Intern'], locked: !hr },
      { key: 'workMode', label: 'Work mode', type: 'select', options: ['Office', 'Hybrid', 'Remote'], locked: !hr },
      { key: 'officeLocation', label: 'Office location', locked: !hr },
      { key: 'businessUnit', label: 'Business unit', locked: !hr },
      { key: 'grade', label: 'Grade', locked: !hr },
      { key: 'team', label: 'Team', locked: !hr },
      { key: 'costCenter', label: 'Cost center', locked: !hr },
      { key: 'status', label: 'Employee status', locked: true },
      { key: 'yearlyLeaveDays', label: 'Leave days per year', type: 'number', min: 0, max: 365, editOnly: true, locked: !hr },
      { key: 'learningProgress', label: 'Learning progress (%)', type: 'number', min: 0, max: 100, editOnly: true, locked: !hr },
      { key: 'performanceScore', label: 'Performance score (0-5)', type: 'number', min: 0, max: 5, step: 0.1, editOnly: true, locked: !hr },
      {
        key: 'managerId',
        label: 'Reporting manager',
        editOnly: true,
        type: 'select',
        options: colleagues.map((c) => ({ value: c.id, label: fullName(c) })),
        locked: !hr,
      },
    ],
  },
];

export const contactGroups: FieldGroup[] = [
  {
    columns: 2,
    fields: [
      { key: 'name', label: 'Contact name', required: true },
      { key: 'relationship', label: 'Relationship', required: true },
      { key: 'phone', label: 'Phone number', type: 'tel', required: true },
      { key: 'alternatePhone', label: 'Alternate phone', type: 'tel' },
      { key: 'address', label: 'Address' },
    ],
  },
];

export const addressGroups: FieldGroup[] = [
  {
    fields: [
      { key: 'line1', label: 'Address line 1', required: true },
      { key: 'line2', label: 'Address line 2' },
      { key: 'landmark', label: 'Landmark' },
      { key: 'city', label: 'City', required: true },
      { key: 'state', label: 'State', required: true },
      { key: 'country', label: 'Country' },
      { key: 'postalCode', label: 'Postal code', required: true },
    ],
  },
];

export const companyGroups: FieldGroup[] = [
  {
    fields: [
      { key: 'name', label: 'Company name', locked: true },
      { key: 'domain', label: 'Domain', locked: true },
      { key: 'email', label: 'Company email', locked: true },
      { key: 'plan', label: 'Plan', locked: true },
      { key: 'moduleList', label: 'Active modules', locked: true },
      { key: 'createdAt', label: 'Registered on', type: 'date', locked: true },
    ],
  },
];
