import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  BadgeDollarSign,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  UserCog,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import api from '../api/api'
import { useAuth } from '../context/authStore'
import { useLanguage } from '../context/LanguageContext'
import AppSidebar from './Appsidebar'
import { useOwnerManagerScope } from '../context/OwnerManagerScope'
import OwnerManagerSelector from '../components/OwnerManagerSelector'

const today = new Date().toISOString().split('T')[0]
const currentMonth = new Date().getMonth() + 1
const currentYear = new Date().getFullYear()
const payrollLabelKeys = {
  Payroll: 'title', 'Net Salary': 'netSalary', 'Daily rate': 'dailyRate',
  'Worked value': 'workedValue', 'Worker items': 'workerItems', 'Failure reason': 'failureReason',
  'Calculate Biweekly Payroll': 'calculateBiweekly', Employee: 'employee', Frequency: 'frequency',
  Period: 'periodColumn', 'Period start': 'periodStart', 'Period end (14th day)': 'periodEnd',
  'Month (monthly only)': 'monthMonthly', 'Year (monthly only)': 'yearMonthly',
  Days: 'days', Advance: 'advance', Approval: 'approval', Payment: 'payment', Actions: 'actions',
  Approve: 'approve', Reject: 'reject', 'Final Approve': 'finalApprove',
  'Request Changes': 'requestChanges', Pay: 'pay',
}
const workerLabelKeys = {
  Workers: 'title', Name: 'name', Code: 'code', Position: 'position', Phone: 'phone',
  'Ejo Heza': 'ejoHeza', Mutuelle: 'mutuelle', Status: 'status', Actions: 'actions',
  'Register Worker': 'register', Company: 'company', Manager: 'manager',
  'First name': 'firstName', 'Last name': 'lastName', Gender: 'gender',
  'National ID': 'nationalId', 'MTN phone number (078… or 079…)': 'phone',
  Address: 'address', 'Hire date': 'hireDate', 'Payment type': 'paymentType',
  'Fixed daily payment (RWF)': 'dailyRate', 'Mutuelle de Santé': 'mutuelle',
}
const payrollConfirmKeys = {
  'Reject this generated payroll?': 'confirmReject',
  'Return this payroll to the accountant for correction?': 'confirmRequestChanges',
  'Validate and pay this employee payroll?': 'confirmPay',
  'Remove this payroll?': 'confirmRemove',
}

function payrollLabel(label, t) {
  const key = payrollLabelKeys[label]
  return key ? t(`payrollPage.${key}`) : label
}

function workerLabel(label, t) {
  const key = workerLabelKeys[label]
  return key ? t(`workersPage.${key}`) : label
}

function workerStatus(value, t) {
  const status = String(value || 'ACTIVE').toUpperCase()
  if (status === 'ACTIVE') return t('workersPage.active')
  if (status === 'INACTIVE') return t('workersPage.inactive')
  return value
}

function workerCell(label, item, render, t) {
  if (label === 'Status') return workerStatus(item.status, t)
  if (label === 'Ejo Heza') return t(item.ejo_heza ? 'common.yes' : 'common.no')
  if (label === 'Mutuelle') return t(item.mutuelle_de_sante ? 'common.yes' : 'common.no')
  return render(item)
}

function payrollGuidanceMessage(guidance, t) {
  if (guidance.last_calculated_period && guidance.suggested_period) {
    return t('payrollPage.priorPeriodMessage', {
      start: guidance.last_calculated_period.start_date,
      end: guidance.last_calculated_period.end_date,
      nextStart: guidance.suggested_period.start_date,
      nextEnd: guidance.suggested_period.end_date,
    })
  }
  if (!guidance.suggested_period) {
    return guidance.message?.startsWith('No workers')
      ? t('payrollPage.noWorkers')
      : t('payrollPage.noRecordedWork')
  }
  return t('payrollPage.firstPeriodMessage', { date: guidance.suggested_period.start_date })
}

function payrollPeriodLabel(payroll, t) {
  return payroll.payroll_frequency === 'BIWEEKLY'
    ? t('payrollPage.dateRange', { start: payroll.payroll_period_start, end: payroll.payroll_period_end })
    : `${payroll.payroll_month}/${payroll.payroll_year}`
}

const payrollStatusKeys = {
  GENERATED: 'statusGenerated', MANAGER_APPROVED: 'statusManagerApproved',
  OWNER_APPROVED: 'statusOwnerApproved', CHANGES_REQUESTED: 'statusChangesRequested',
  REJECTED: 'statusRejected', APPROVED: 'statusApproved', PAID: 'statusPaid',
  FAILED: 'statusFailed', PROCESSING: 'statusProcessing', PENDING: 'statusPending',
}

const resourceConfig = {
  companies: {
    title: 'Companies',
    subtitle: 'Register and maintain mining companies.',
    icon: Building2,
    endpoint: '/companies',
    idKey: 'company_id',
    createLabel: 'Register Company',
    form: [
      ['company_name', 'Company name', 'text', true],
      ['mining_license_number', 'Mining license', 'text', true],
      ['tin_number', 'TIN number', 'text', true],
      ['phone', 'Phone', 'text', true],
      ['email', 'Email', 'email', true],
      ['province', 'Province', 'text', true],
      ['district', 'District', 'text', true],
      ['sector', 'Sector', 'text', true],
      ['village', 'Village', 'text', true],
      ['registration_date', 'Registration date', 'date', true],
      ['address', 'Address', 'textarea', true],
    ],
    empty: {
      company_name: '',
      mining_license_number: '',
      tin_number: '',
      phone: '',
      email: '',
      province: '',
      district: '',
      sector: '',
      village: '',
      address: '',
      registration_date: today,
    },
    columns: [
      ['Company', (item) => item.company_name],
      ['License', (item) => item.mining_license_number || '-'],
      ['TIN', (item) => item.tin_number || '-'],
      ['Phone', (item) => item.phone || '-'],
      ['Location', (item) => [item.district, item.province].filter(Boolean).join(', ') || '-'],
    ],
  },
  admins: {
    title: 'Admins',
    subtitle: 'Create and maintain Super Admin accounts.',
    icon: Shield,
    endpoint: '/admins',
    idKey: 'admin_id',
    createLabel: 'Create Admin',
    empty: {
      username: '',
      password: '',
      full_name: '',
      phone: '',
      email: '',
    },
    form: [
      ['full_name', 'Full name', 'text', true],
      ['username', 'Username', 'text', true],
      ['password', 'Password', 'password', true, 'createOnly'],
      ['phone', 'Phone', 'text', true],
      ['email', 'Email', 'email', true],
    ],
    columns: [
      ['Name', (item) => item.full_name || '-'],
      ['Username', (item) => item.username || '-'],
      ['Phone', (item) => item.phone || '-'],
      ['Email', (item) => item.email || '-'],
      ['Created', (item) => formatDate(item.created_at)],
    ],
  },
  owners: {
    title: 'Owners',
    subtitle: 'Create, update, and deactivate company owner accounts.',
    icon: UserCog,
    endpoint: '/owners',
    idKey: 'user_id',
    createLabel: 'Create Owner',
    related: ['companies'],
    empty: {
      company_id: '',
      first_name: '',
      last_name: '',
      gender: '',
      date_of_birth: '',
      national_id: '',
      phone: '',
      email: '',
      address: '',
      hire_date: today,
      monthly_salary: '',
      department_name: 'Administration',
      position_name: 'Owner',
      profile_photo: '',
      username: '',
      password: '',
    },
    form: [
      ['company_id', 'Company', 'company', true],
      ['first_name', 'First name', 'text', true],
      ['last_name', 'Last name', 'text', true],
      ['gender', 'Gender', 'gender', true],
      ['date_of_birth', 'Date of birth', 'date', true],
      ['national_id', 'National ID', 'text', true],
      ['phone', 'Phone', 'text', true],
      ['email', 'Email', 'email', true],
      ['address', 'Address', 'text', true],
      ['hire_date', 'Hire date', 'date', true],
      ['monthly_salary', 'Monthly salary', 'number', true],
      ['department_name', 'Department', 'text', true],
      ['position_name', 'Position', 'text', true],
      ['profile_photo', 'Profile photo URL', 'text', false],
      ['username', 'Username', 'text', true],
      ['password', 'Password', 'password', true, 'createOnly'],
    ],
    columns: [
      ['Name', (item) => employeeName(item)],
      ['Username', (item) => item.username || '-'],
      ['Company', (item) => item.employees?.company_id || '-'],
      ['Phone', (item) => item.employees?.phone || '-'],
      ['Status', (item) => (item.is_active === false ? 'Inactive' : 'Active')],
    ],
  },
  managers: staffConfig('Managers', '/managers', 'manager', UserCog),
  accountants: staffConfig('Accountants', '/accountants', 'accountant', Users),
  workers: {
    title: 'Workers',
    subtitle: 'Register workers with only the operational and benefit details required.',
    icon: Users,
    endpoint: '/workers',
    idKey: 'employee_id',
    createLabel: 'Register Worker',
    related: ['companies', 'positions', 'managers'],
    empty: {
      company_id: '',
      manager_user_id: '',
      position_id: '',
      first_name: '',
      last_name: '',
      gender: '',
      national_id: '',
      phone: '',
      address: '',
      hire_date: today,
      daily_rate: '',
      payment_type: 'FIXED_DAILY',
      ejo_heza: false,
      mutuelle_de_sante: false,
    },
    form: [
      ['company_id', 'Company', 'company', true],
      ['manager_user_id', 'Manager', 'manager', false],
      ['position_id', 'Position', 'position', true],
      ['first_name', 'First name', 'text', true],
      ['last_name', 'Last name', 'text', true],
      ['gender', 'Gender', 'gender', true],
      ['national_id', 'National ID', 'text', true],
      ['phone', 'MTN phone number (078… or 079…)', 'text', true],
      ['address', 'Address', 'text', true],
      ['hire_date', 'Hire date', 'date', true],
      ['payment_type', 'Payment type', 'paymenttype', true],
      ['daily_rate', 'Fixed daily payment (RWF)', 'number', false],
      ['ejo_heza', 'Ejo Heza', 'yesno', true],
      ['mutuelle_de_sante', 'Mutuelle de Santé', 'yesno', true],
    ],
    columns: [
      ['Name', (item) => employeeName(item)],
      ['Code', (item) => item.employee_code || '-'],
      ['Position', (item) => item.positions?.position_name || '-'],
      ['Phone', (item) => item.phone || '-'],
      ['Ejo Heza', (item) => item.ejo_heza ? 'Yes' : 'No'],
      ['Mutuelle', (item) => item.mutuelle_de_sante ? 'Yes' : 'No'],
      ['Status', (item) => item.status || 'ACTIVE'],
    ],
  },
  roles: {
    title: 'Roles',
    subtitle: 'View system roles configured in the backend.',
    icon: Shield,
    endpoint: '/roles',
    idKey: 'role_id',
    readonly: true,
    columns: [
      ['Role', (item) => item.role_name],
      ['Description', (item) => item.description || '-'],
      ['Created', (item) => formatDate(item.created_at)],
    ],
  },
  advances: {
    title: 'Salary Advances',
    subtitle: 'Request, review, approve, and remove salary advances.',
    icon: BadgeDollarSign,
    endpoint: '/advances',
    idKey: 'advance_id',
    createLabel: 'Request Advance',
    createRoles: ['ACCOUNTANT'],
    related: ['employees'],
    empty: {
      employee_id: '',
      amount: '',
      reason: '',
    },
    form: [
      ['employee_id', 'Employee', 'employee', true],
      ['amount', 'Amount', 'number', true],
      ['reason', 'Reason', 'textarea', true],
    ],
    columns: [
      ['Employee', (item) => employeeName(item)],
      ['Amount', (item) => `${Number(item.amount || 0).toLocaleString()} RWF`],
      ['Status', (item) => item.status || '-'],
      ['Payment', (item) => statusBadge(item.payment_status || 'UNPAID')],
      ['Paid', (item) => formatDate(item.payment_date)],
      ['Balance', (item) => `${Number(item.remaining_balance || 0).toLocaleString()} RWF`],
      ['Deducted', (item) => `${Number(item.amount_deducted || 0).toLocaleString()} RWF`],
      ['Requested', (item) => formatDate(item.request_date || item.created_at)],
      ['Reason', (item) => item.reason || '-'],
    ],
    actions: [
      {
        label: 'Manager Approve',
        icon: CheckCircle2,
        roles: ['MANAGER'],
        show: (item) => ['PENDING_MANAGER', 'CHANGES_REQUESTED'].includes(item.status),
        run: (item) => api.put(`/advance-approvals/${item.advance_id}/approve`),
      },
      {
        label: 'Request Changes',
        icon: XCircle,
        roles: ['MANAGER'],
        show: (item) => item.status === 'PENDING_MANAGER',
        confirm: 'Return this advance request to the accountant?',
        run: (item) => api.put(`/advance-approvals/${item.advance_id}/reject`, { reason: 'Changes requested' }),
      },
      {
        label: 'Final Approve',
        icon: CheckCircle2,
        roles: ['OWNER'],
        show: (item) => item.status === 'PENDING_OWNER',
        run: (item) => api.put(`/advance-approvals/${item.advance_id}/approve`),
      },
      {
        label: 'Request Changes',
        icon: XCircle,
        roles: ['OWNER'],
        show: (item) => item.status === 'PENDING_OWNER',
        confirm: 'Return this advance request to the accountant?',
        run: (item) => api.put(`/advance-approvals/${item.advance_id}/reject`, { reason: 'Changes requested' }),
      },
      {
        label: 'Pay Advance',
        icon: CreditCard,
        roles: ['OWNER'],
        show: (item) => item.status === 'OWNER_APPROVED' && item.payment_status !== 'PAID',
        confirm: 'Process this INTERNAL/TEST advance payment?',
        run: (item) => api.post(`/advance-approvals/${item.advance_id}/pay`),
      },
    ],
  },
  payments: {
    title: 'Payments',
    subtitle: 'Review payment queue, payment history, and payroll payment reports.',
    icon: CreditCard,
    endpoint: '/payments',
    idKey: 'payment_id',
    readonly: true,
    topActions: [
      {
        label: 'Pay All Employees',
        roles: ['OWNER'],
        confirm: 'Validate and pay every approved payroll employee?',
        run: () => api.post('/payments/pay-all'),
      },
      {
        label: 'Download Report',
        icon: Download,
        roles: ['OWNER'],
        run: downloadPaymentReport,
      },
    ],
    columns: [
      ['Employee', (item) => employeeName(item)],
      ['Amount', (item) => `${Number(item.amount || 0).toLocaleString()} RWF`],
      ['Phone', (item) => item.receiver_phone || item.phone || '-'],
      ['Method', (item) => item.payment_method || '-'],
      ['Status', (item) => statusBadge(item.payment_status || '-')],
      ['Reference', (item) => item.reference_id || item.transaction_reference || '-'],
      ['Failure', (item) => item.failure_reason || '-'],
    ],
  },
  reports: {
    title: 'Reports',
    subtitle: 'Create activity-based reports and move them through manager and owner approval.',
    icon: FileText,
    endpoint: '/reports',
    idKey: 'report_id',
    createLabel: 'Generate Report from Activities',
    createRoles: ['ACCOUNTANT'],
    editShow: (item) => ['DRAFT', 'CHANGES_REQUESTED'].includes(item.status || 'DRAFT'),
    empty: {
      company_id: '',
      report_date: today,
      report_type: 'DAILY',
      report_range_preset: '',
      period_start: '',
      period_end: '',
      title: '',
      report_content: '',
    },
    form: [
      ['company_id', 'Company', 'company', true],
      ['report_type', 'Report period', 'reporttype', true],
      ['report_range_preset', 'Quick period', 'reportpreset', false, 'createOnly'],
      ['report_date', 'Date inside the report period', 'date', true],
      ['period_start', 'Custom period start', 'date', true, 'customOnly'],
      ['period_end', 'Custom period end', 'date', true, 'customOnly'],
      ['title', 'Report title (optional correction)', 'text', false, 'editOnly'],
      ['report_content', 'Correction note', 'textarea', false, 'editOnly'],
    ],
    related: ['companies'],
    columns: [
      ['Period', (item) => item.report_type && item.period_start && item.period_end ? `${item.report_type}: ${item.period_start} to ${item.period_end}` : reportSummary(item).report_period ? `${reportSummary(item).report_period.type}: ${reportSummary(item).report_period.start} to ${reportSummary(item).report_period.end}` : item.report_date],
      ['Accountant', (item) => employeeName(item)],
      ['Attendance', (item) => `${item.attendance_summary?.present || 0} present / ${item.attendance_summary?.hours || 0} hrs`],
      ['Production result', (item) => `${Number(item.production_summary?.net_result || 0).toLocaleString()} RWF`],
      ['Status', (item) => statusBadge(item.status || 'DRAFT')],
      ['Manager review', (item) => formatDate(item.manager_reviewed_at)],
      ['Owner review', (item) => formatDate(item.owner_reviewed_at)],
      ['Correction / deletion note', (item) => item.status === 'DELETE_REQUESTED' ? item.deletion_request_reason || 'Deletion requested' : item.status === 'CHANGES_REQUESTED' ? item.manager_decision_reason || item.owner_decision_reason || 'Changes requested' : '—'],
    ],
    actions: [
      {
        label: 'View full report table',
        icon: FileText,
        roles: ['ACCOUNTANT', 'MANAGER', 'OWNER'],
        detail: true,
      },
      { label: 'Download report PDF', icon: Download, roles: ['ACCOUNTANT', 'MANAGER', 'OWNER'], download: true },
      {
        label: 'Manager Approve',
        icon: CheckCircle2,
        roles: ['MANAGER'],
        show: (item) => item.status === 'PENDING_MANAGER',
        run: (item) => api.put(`/reports/${item.report_id}/review`, { decision: 'approve' }),
      },
      {
        label: 'Refresh and send report',
        icon: FileText,
        roles: ['ACCOUNTANT'],
        show: (item) => ['DRAFT', 'CHANGES_REQUESTED'].includes(item.status || 'DRAFT'),
        run: (item) => api.put(`/reports/${item.report_id}/send`),
      },
      {
        label: 'Request Changes',
        icon: XCircle,
        roles: ['MANAGER'],
        show: (item) => item.status === 'PENDING_MANAGER',
        confirm: 'Request corrections from the accountant?',
        commentsPrompt: 'Explain the corrections needed for the accountant:',
        run: (item, comments) => api.put(`/reports/${item.report_id}/review`, { decision: 'reject', comments }),
      },
      {
        label: 'Final Approve',
        icon: CheckCircle2,
        roles: ['OWNER'],
        show: (item) => item.status === 'PENDING_OWNER',
        run: (item) => api.put(`/reports/${item.report_id}/review`, { decision: 'approve' }),
      },
      {
        label: 'Request Changes',
        icon: XCircle,
        roles: ['OWNER'],
        show: (item) => item.status === 'PENDING_OWNER',
        confirm: 'Return this report to the accountant for correction?',
        commentsPrompt: 'Explain the corrections needed for the accountant:',
        run: (item, comments) => api.put(`/reports/${item.report_id}/review`, { decision: 'reject', comments }),
      },
      {
        label: 'Request deletion', icon: Trash2, roles: ['ACCOUNTANT'], show: (item) => item.status !== 'DELETE_REQUESTED', commentsPrompt: 'Why should this report be deleted? This will be sent to the manager:', confirm: 'Send a deletion request to the manager?', run: (item, reason) => api.put(`/reports/${item.report_id}/delete-request`, { reason }),
      },
      { label: 'Approve deletion', icon: Trash2, roles: ['MANAGER'], show: (item) => item.status === 'DELETE_REQUESTED', confirm: 'Delete this report permanently? This cannot be undone.', run: (item) => api.put(`/reports/${item.report_id}/delete-review`, { decision: 'approve' }) },
      { label: 'Keep report', icon: XCircle, roles: ['MANAGER'], show: (item) => item.status === 'DELETE_REQUESTED', commentsPrompt: 'Why should this report be kept?', run: (item, comments) => api.put(`/reports/${item.report_id}/delete-review`, { decision: 'reject', comments }) },
    ],
  },
  payrolls: {
    title: 'Payroll',
    subtitle: 'Generate attendance-based payroll, then submit it for manager and owner approval.',
    icon: BadgeDollarSign,
    endpoint: '/payroll',
    idKey: 'payroll_id',
    createLabel: 'Calculate Biweekly Payroll',
    createRoles: ['ACCOUNTANT'],
    related: ['employees'],
    empty: {
      employee_id: '',
      payroll_frequency: 'BIWEEKLY',
      payroll_period_start: '',
      payroll_period_end: '',
      payroll_month: currentMonth,
      payroll_year: currentYear,
    },
    form: [
      ['employee_id', 'Employee', 'employee', true],
      ['payroll_frequency', 'Frequency', 'frequency', true],
      ['payroll_period_start', 'Period start', 'date', true],
      ['payroll_period_end', 'Period end (14th day)', 'date', true],
      ['payroll_month', 'Month (monthly only)', 'number', true],
      ['payroll_year', 'Year (monthly only)', 'number', true],
    ],
    createEndpoint: '/payroll/generate',
    noEdit: true,
    columns: [
      ['Employee', (item) => employeeName(item)],
      ['Period', (item) => item.payroll_frequency === 'BIWEEKLY'
        ? `${item.payroll_period_start} to ${item.payroll_period_end}`
        : `${item.payroll_month}/${item.payroll_year}`],
      ['Days', (item) => <span className="font-semibold text-blue-700">{item.days_worked ?? 0} worked</span>],
      ['Daily rate', (item) => <span className="font-semibold text-blue-700">{Number(item.employees?.daily_rate || 0).toLocaleString()} RWF</span>],
      ['Worked value', (item) => <span className="rounded bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">+{Number(item.basic_salary || 0).toLocaleString()} RWF</span>],
      ['Advance', (item) => <span className="rounded bg-red-50 px-2 py-1 font-semibold text-red-700">−{Number(item.advance_deduction || 0).toLocaleString()} RWF</span>],
      ['Worker items', (item) => <span className="rounded bg-amber-50 px-2 py-1 font-semibold text-amber-700">−{Number(item.consumption_deduction || 0).toLocaleString()} RWF</span>],
      ['Net Salary', (item) => <span className="rounded bg-cyan-50 px-2 py-1 font-bold text-cyan-800">={Number(item.net_salary || 0).toLocaleString()} RWF</span>],
      ['Approval', (item) => statusBadge(item.approval_status || 'GENERATED')],
      ['Payment', (item) => statusBadge(item.payment_status || 'GENERATED')],
      ['Failure reason', (item) => item.failure_reason ? <span className="max-w-48 whitespace-normal text-xs font-medium text-red-700">{item.failure_reason}</span> : <span className="text-xs text-slate-400">—</span>],
    ],
    actions: [
      {
        label: 'Approve',
        icon: CheckCircle2,
        roles: ['MANAGER'],
        show: (item) => ['GENERATED', 'CHANGES_REQUESTED'].includes(item.approval_status || 'GENERATED'),
        run: (item) => api.put(`/payroll-approvals/${item.payroll_id}/approve`),
      },
      {
        label: 'Reject',
        icon: XCircle,
        roles: ['MANAGER'],
        show: (item) => ['GENERATED', 'CHANGES_REQUESTED'].includes(item.approval_status || 'GENERATED'),
        confirm: 'Reject this generated payroll?',
        run: (item) => api.put(`/payroll-approvals/${item.payroll_id}/reject`),
      },
      {
        label: 'Final Approve',
        icon: CheckCircle2,
        roles: ['OWNER'],
        show: (item) => item.approval_status === 'MANAGER_APPROVED',
        run: (item) => api.put(`/payroll-approvals/${item.payroll_id}/approve`),
      },
      {
        label: 'Request Changes',
        icon: XCircle,
        roles: ['OWNER'],
        show: (item) => item.approval_status === 'MANAGER_APPROVED',
        confirm: 'Return this payroll to the accountant for correction?',
        run: (item) => api.put(`/payroll-approvals/${item.payroll_id}/reject`),
      },
      {
        label: 'Pay',
        icon: CreditCard,
        roles: ['OWNER'],
        show: (item) => item.approval_status === 'OWNER_APPROVED' && item.payment_status === 'APPROVED',
        confirm: 'Validate and pay this employee payroll?',
        run: (item) => api.post('/payments/pay-all', { payroll_id: item.payroll_id }),
      },
    ],
  },
}

function staffConfig(title, endpoint, label, Icon) {
  return {
    title,
    subtitle: `Create, update, and deactivate ${title.toLowerCase()}.`,
    icon: Icon,
    endpoint,
    idKey: 'user_id',
    createLabel: label === 'accountant' ? 'Create Accountant Account' : 'Create Manager Account',
    related: ['companies', 'positions', 'managers'],
    empty: {
      company_id: '',
      manager_user_id: '',
      position_id: '',
      first_name: '',
      last_name: '',
      gender: '',
      date_of_birth: '',
      national_id: '',
      phone: '',
      email: '',
      address: '',
      hire_date: today,
      monthly_salary: '',
      daily_rate: '',
      profile_photo: '',
      username: '',
      password: '',
    },
    form: [
      ['company_id', 'Company', 'company', true],
      ['manager_user_id', label === 'accountant' ? 'Assigned manager (one accountant only)' : 'Manager', 'manager', label === 'accountant'],
      ['position_id', 'Position', 'position', true],
      ...(label === 'accountant' ? [] : [['employee_code', 'Employee code', 'text', true]]),
      ['first_name', 'First name', 'text', true],
      ['last_name', 'Last name', 'text', true],
      ['gender', 'Gender', 'gender', true],
      ['date_of_birth', 'Date of birth', 'date', true],
      ['national_id', 'National ID', 'text', true],
      ['phone', 'Phone', 'text', true],
      ['email', 'Email', 'email', true],
      ['address', 'Address', 'text', true],
      ['hire_date', 'Hire date', 'date', true],
      ['monthly_salary', 'Monthly salary', 'number', true],
      ['daily_rate', 'Daily rate', 'number', true],
      ['profile_photo', 'Profile photo URL', 'text', false],
      ['username', 'Username', 'text', true],
      ['password', 'Password', 'password', true, 'createOnly'],
    ],
    columns: [
      ['Name', (item) => employeeName(item)],
      ['Username', (item) => item.username || '-'],
      ['Role', (item) => item.roles?.role_name || '-'],
      ['Phone', (item) => item.employees?.phone || '-'],
      ['Status', (item) => (item.is_active === false ? 'Inactive' : 'Active')],
    ],
  }
}

export default function ManagementPage({ resource }) {
  const config = resourceConfig[resource]
  const { user } = useAuth()
  const { t } = useLanguage()
  const currentTranslate = useRef(t)
  currentTranslate.current = t
  const isPayroll = resource === 'payrolls'
  const isWorkers = resource === 'workers'
  const visibleLabel = (label) => isPayroll ? payrollLabel(label, t) : isWorkers ? workerLabel(label, t) : label
  const { managerId, managers } = useOwnerManagerScope()
  const [items, setItems] = useState([])
  const [related, setRelated] = useState({ companies: [], positions: [], employees: [], managers: [] })

  const allowedCompanyIds = useMemo(() => {
    const ids = Array.isArray(user?.company_ids) ? [...user.company_ids] : []
    if (user?.company_id && !ids.includes(user.company_id)) {
      ids.push(user.company_id)
    }
    return ids.map(String)
  }, [user?.company_id, user?.company_ids])

  const isAllowedCompany = useCallback((company) => {
    if (!company || user?.role_name === 'SUPER_ADMIN') return true
    return !allowedCompanyIds.length || allowedCompanyIds.includes(String(company.company_id))
  }, [allowedCompanyIds, user?.role_name])
  const [form, setForm] = useState(config.empty || {})
  const [editing, setEditing] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [batchSaving, setBatchSaving] = useState(false)
  const [batchResult, setBatchResult] = useState(null)
  const [flexiblePayrollPeriod, setFlexiblePayrollPeriod] = useState({ start: '', end: '' })
  const [advanceBatchSaving, setAdvanceBatchSaving] = useState(false)
  const [advanceBatchResult, setAdvanceBatchResult] = useState(null)
  const [payrollGuidance, setPayrollGuidance] = useState(null)
  const [advanceEligibility, setAdvanceEligibility] = useState(null)
  const [search, setSearch] = useState('')
  const [reportDetail, setReportDetail] = useState(null)
  const [page, setPage] = useState(1)
  const pageSize = 10

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const requests = [api.get(config.endpoint)]
      const relatedKeys = config.related || []
      relatedKeys.forEach((key) => {
        if (key === 'companies') requests.push(api.get('/companies'))
        if (key === 'positions') requests.push(api.get('/positions'))
        // /employees is intentionally the fixed-attendance selector. Use the
        // scoped worker directory, then apply each workflow's worker type.
        if (key === 'employees') requests.push(api.get('/workers'))
        if (key === 'managers') requests.push(api.get('/managers'))
      })

      const responses = await Promise.all(requests)
      setItems(asArray(responses[0]))

      const nextRelated = { companies: [], positions: [], employees: [], managers: [] }
      relatedKeys.forEach((key, index) => {
        const list = asArray(responses[index + 1])
        nextRelated[key] = key === 'companies'
          ? list.filter(isAllowedCompany)
          : key === 'employees' && ['advances', 'payrolls'].includes(resource)
            ? list.filter((worker) => worker.payment_type !== 'FLEXIBLE_DAILY')
            : list
      })
      setRelated(nextRelated)
    } catch (error) {
      toast.error(error.response?.data?.message || (isPayroll ? t('payrollPage.loadFailed') : isWorkers ? currentTranslate.current('workersPage.loadFailed') : `Failed to load ${config.title.toLowerCase()}`))
    } finally {
      setLoading(false)
    }
  }, [config.endpoint, config.related, config.title, isAllowedCompany])

  useEffect(() => {
    setForm(config.empty || {})
    setEditing(null)
    loadData()
  }, [config.empty, loadData, resource])

  useEffect(() => {
    if (!user || user.role_name === 'SUPER_ADMIN') return
    const formFields = config.form || []
    if (!formFields.some(([field]) => field === 'company_id')) return
    const allowedCompanies = related.companies
    if (allowedCompanies.length === 1 && !editing && !form.company_id) {
      setForm((current) => ({ ...current, company_id: String(allowedCompanies[0].company_id) }))
    }
  }, [user, config.form, related.companies, editing, form.company_id, resource])

  useEffect(() => {
    if (config.endpoint !== '/advances' || !form.employee_id || editing) {
      setAdvanceEligibility(null)
      return
    }
    let active = true
    api.get(`/advances/eligibility/${form.employee_id}`)
      .then((response) => { if (active) setAdvanceEligibility(response.data?.data || null) })
      .catch((error) => {
        if (active) setAdvanceEligibility({ error: error.response?.data?.message || 'Unable to calculate advance eligibility.' })
      })
    return () => { active = false }
  }, [config.endpoint, editing, form.employee_id])

  useEffect(() => {
    if (config.endpoint !== '/payroll') {
      setPayrollGuidance(null)
      return
    }
    let active = true
    api.get('/payroll/guidance')
      .then((response) => {
        if (!active) return
        const guidance = response.data?.data || null
        setPayrollGuidance(guidance)
        if (guidance?.suggested_period) {
          setForm((current) => ({
            ...current,
            payroll_period_start: current.payroll_period_start || guidance.suggested_period.start_date,
            payroll_period_end: current.payroll_period_end || guidance.suggested_period.end_date,
          }))
        }
      })
      .catch((error) => { if (active) setPayrollGuidance({ error: error.response?.data?.message || 'Could not load payroll date guidance.' }) })
    return () => { active = false }
  }, [config.endpoint, resource])

  const managerScopedItems = useMemo(() => {
    if (user?.role_name !== 'OWNER' || !managerId) return items
    return items.filter((item) => (item.manager_user_id || item.employees?.manager_user_id) === managerId)
  }, [items, managerId, user?.role_name])

  const filteredItems = useMemo(() => {
    const term = search.toLowerCase()
    return managerScopedItems.filter((item) => JSON.stringify(item).toLowerCase().includes(term))
  }, [managerScopedItems, search])

  const managerScopeName = managerId ? managers.find((manager) => manager.user_id === managerId)?.name || (isPayroll ? t('payrollPage.selectedManager') : isWorkers ? t('workersPage.selectedManager') : 'Selected manager') : (isPayroll || isWorkers ? t('navigation.allManagers') : 'All managers')
  const scopedAmount = useMemo(() => managerScopedItems.reduce((total, item) => total + Number(item.net_salary ?? item.amount ?? item.total_amount ?? 0), 0), [managerScopedItems])
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize))
  const pagedItems = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredItems.slice(start, start + pageSize)
  }, [filteredItems, page])

  useEffect(() => {
    setPage(1)
  }, [search, resource])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const layoutWithSidebar = ['SUPER_ADMIN', 'OWNER', 'MANAGER', 'ACCOUNTANT'].includes(user?.role_name)
  const Icon = config.icon
  const canCreateResource = !config.readonly && (!config.createRoles || config.createRoles.includes(user?.role_name))

  const setField = (field, value) => {
    if (config.endpoint === '/reports' && field === 'report_range_preset' && value) {
      const end = new Date(`${today}T00:00:00`)
      const start = new Date(end)
      const weeks = Number(value)
      start.setDate(start.getDate() - ((start.getDay() || 7) - 1) - (weeks * 7))
      end.setTime(start.getTime())
      end.setDate(end.getDate() + (weeks * 7) - 1)
      const iso = (date) => date.toISOString().slice(0, 10)
      setForm((current) => ({ ...current, report_range_preset: value, report_type: 'CUSTOM', period_start: iso(start), period_end: iso(end), report_date: iso(end) }))
      return
    }
    setForm((current) => ({ ...current, [field]: value }))
  }

  const beginEdit = (item) => {
    setEditing(item)
    const next = { ...(config.empty || {}) }

    Object.keys(next).forEach((key) => {
      next[key] = item[key] ?? item.employees?.[key] ?? ''
    })

    delete next.password
    setForm(next)
  }

  const resetForm = () => {
    setForm(config.empty || {})
    setEditing(null)
  }

  const payload = () => {
    const next = { ...form }
    ;['monthly_salary', 'daily_rate', 'amount', 'payroll_month', 'payroll_year'].forEach((key) => {
      if (next[key] !== '' && next[key] !== undefined) next[key] = Number(next[key])
    })
    delete next.report_range_preset
    // Company scope comes from the JWT for operational roles.  Do not send a
    // selectable company ID from Manager/Accountant worker onboarding.
    if (['MANAGER', 'ACCOUNTANT'].includes(user?.role_name) && config.endpoint === '/workers') {
      delete next.company_id
    }
    return next
  }

  const saveItem = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        await api.put(`${config.endpoint}/${editing[config.idKey]}`, payload())
        toast.success(isPayroll ? t('payrollPage.updated') : isWorkers ? t('workersPage.updated') : `${singular(config.title)} updated`)
      } else {
        await api.post(config.createEndpoint || config.endpoint, payload())
        toast.success(isPayroll ? t('payrollPage.generatedOne') : isWorkers ? t('workersPage.created') : `${singular(config.title)} created`)
      }
      resetForm()
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || (isPayroll ? t('payrollPage.saveFailed') : isWorkers ? t('workersPage.saveFailed') : 'Save failed'))
    } finally {
      setSaving(false)
    }
  }

  const generatePayrollForAll = async () => {
    if (!form.payroll_period_start || !form.payroll_period_end) {
      toast.error(t('payrollPage.chooseBiweeklyDates'))
      return
    }
    if (!window.confirm(t('payrollPage.batchConfirm', { start: form.payroll_period_start, end: form.payroll_period_end }))) return
    setBatchSaving(true)
    setBatchResult(null)
    try {
      const response = await api.post('/payroll/generate-all', payload())
      setBatchResult(response.data?.data || {})
      toast.success(response.data?.message || t('payrollPage.batchCompleted'))
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || t('payrollPage.batchFailed'))
    } finally {
      setBatchSaving(false)
    }
  }

  const generateFlexibleWeeklyPayroll = async () => {
    if (!flexiblePayrollPeriod.start || !flexiblePayrollPeriod.end) {
      toast.error(t('payrollPage.chooseWeeklyDates'))
      return
    }
    if (!window.confirm(t('payrollPage.flexibleConfirm', { start: flexiblePayrollPeriod.start, end: flexiblePayrollPeriod.end }))) return
    setBatchSaving(true)
    setBatchResult(null)
    try {
      const response = await api.post('/payroll/generate-flexible-weekly', { payroll_frequency: 'WEEKLY', payroll_period_start: flexiblePayrollPeriod.start, payroll_period_end: flexiblePayrollPeriod.end })
      setBatchResult(response.data?.data || {})
      toast.success(response.data?.message || t('payrollPage.flexibleCompleted'))
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || t('payrollPage.flexibleFailed'))
    } finally {
      setBatchSaving(false)
    }
  }

  const generateAdvancesForAll = async () => {
    if (!window.confirm('Create the allowed first-week advance for every eligible worker in your manager scope? Workers without six new workdays or with an advance already requested will be skipped.')) return
    setAdvanceBatchSaving(true)
    setAdvanceBatchResult(null)
    try {
      const response = await api.post('/advances/generate-all', { reason: form.reason || 'Automatic first-week advance based on recorded work.' })
      setAdvanceBatchResult(response.data?.data || {})
      toast.success(response.data?.message || 'Advance batch completed.')
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Advance batch failed')
    } finally {
      setAdvanceBatchSaving(false)
    }
  }

  const deleteItem = async (item) => {
    if (!window.confirm(isPayroll ? t('payrollPage.confirmRemove') : isWorkers ? t('workersPage.confirmRemove') : `Remove this ${singular(config.title).toLowerCase()}?`)) return
    try {
      await api.delete(`${config.endpoint}/${item[config.idKey]}`)
      toast.success(isPayroll ? t('payrollPage.removed') : isWorkers ? t('workersPage.removed') : `${singular(config.title)} removed`)
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || (isPayroll ? t('payrollPage.removeFailed') : isWorkers ? t('workersPage.removeFailed') : 'Remove failed'))
    }
  }

  const runAction = async (action, item) => {
    if (action.detail) {
      setReportDetail(item)
      return
    }
    const actionLabel = isPayroll ? visibleLabel(action.label) : action.label
    const confirmKey = isPayroll ? payrollConfirmKeys[action.confirm] : null
    if (action.confirm && !window.confirm(confirmKey ? t(`payrollPage.${confirmKey}`) : action.confirm)) return
    let comments
    if (action.commentsPrompt) {
      comments = window.prompt(action.commentsPrompt)
      if (comments === null || !comments.trim()) return
    }
    try {
      if (action.download) {
        const start = item.period_start || item.report_date
        const end = item.period_end || item.report_date
        const response = await api.get('/downloads/reports/pdf', { params: { start, end }, responseType: 'blob' })
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }))
        const link = document.createElement('a'); link.href = url; link.setAttribute('download', `operations-report-${start}-to-${end}.pdf`); document.body.appendChild(link); link.click(); link.remove(); window.URL.revokeObjectURL(url)
        toast.success('Report PDF downloaded.')
        return
      }
      const result = await action.run(item, comments)
      toast.success(result?.data?.message || (isPayroll ? t('payrollPage.actionComplete', { action: actionLabel }) : `${action.label} complete`))
      loadData()
    } catch (error) {
      toast.error(error.response?.data?.message || (isPayroll ? t('payrollPage.actionFailed', { action: actionLabel }) : `${action.label} failed`))
    }
  }

  const content = (
    <main className="flex-1 p-4 md:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100">
              <Icon size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{visibleLabel(config.title)}</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">{isPayroll ? t('payrollPage.subtitle') : isWorkers ? t('workersPage.subtitle') : config.subtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <OwnerManagerSelector compact />
            {(config.topActions || [])
              .filter((action) => !action.roles || action.roles.includes(user?.role_name))
              .map((action) => (
              (() => {
                const TopActionIcon = action.icon || CheckCircle2
                return (
              <button
                type="button"
                key={action.label}
                onClick={() => runAction(action)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-700"
              >
                <TopActionIcon size={16} />
                {action.label}
              </button>
                )
              })()
            ))}
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RefreshCw size={16} />
              {isPayroll ? t('payrollPage.refresh') : isWorkers ? t('workersPage.refresh') : 'Refresh'}
            </button>
          </div>
        </header>

        {user?.role_name === 'OWNER' && ['workers', 'payrolls', 'advances', 'payments', 'reports', 'accountants'].includes(resource) && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50/60 px-4 py-3 text-sm">
            <p className="text-slate-700"><span className="font-semibold">{isPayroll ? t('payrollPage.scope') : isWorkers ? t('workersPage.scope') : 'Manager scope'}:</span> {managerScopeName}</p>
            <p className="text-slate-700"><span className="font-semibold">{isPayroll ? t('payrollPage.records') : isWorkers ? t('workersPage.records') : 'Records'}:</span> {managerScopedItems.length}{['payrolls', 'advances', 'payments'].includes(resource) ? ` · ${isPayroll ? t('payrollPage.total') : 'Total'}: ${Number(scopedAmount).toLocaleString()} RWF` : ''}</p>
          </section>
        )}

        {resource === 'payments' && user?.role_name === 'OWNER' && <PaymentBatches managerId={managerId} onPaid={loadData} />}

        <section className={`grid gap-4 ${canCreateResource ? 'lg:grid-cols-[420px_1fr]' : ''}`}>
          {canCreateResource && (
            <form onSubmit={saveItem} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {isPayroll ? (editing ? t('payrollPage.editing') : t('payrollPage.create')) : isWorkers ? (editing ? t('workersPage.editing') : t('workersPage.create')) : (editing ? 'Editing' : 'Create')}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">{isPayroll ? t('payrollPage.details') : isWorkers ? t('workersPage.details') : `${singular(config.title)} Details`}</h2>
                </div>
                {editing && (
                  <button type="button" onClick={resetForm} className="rounded-md p-2 text-slate-400 hover:bg-slate-100">
                    <X size={18} />
                  </button>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
                {config.form.map(([field, label, type, required, mode]) => {
                  if (editing && mode === 'createOnly') return null
                  if (!editing && mode === 'editOnly') return null
                  if (mode === 'customOnly' && form.report_type !== 'CUSTOM') return null
                  if (field === 'company_id' && config.endpoint === '/workers' && ['MANAGER', 'ACCOUNTANT'].includes(user?.role_name)) return null
                  if (config.endpoint === '/payroll' && form.payroll_frequency === 'BIWEEKLY' && ['payroll_month', 'payroll_year'].includes(field)) return null
                  if (config.endpoint === '/payroll' && form.payroll_frequency !== 'BIWEEKLY' && ['payroll_period_start', 'payroll_period_end'].includes(field)) return null
                  return (
                    <Field
                      key={field}
                      label={visibleLabel(label)}
                      type={type}
                      value={form[field] ?? ''}
                      required={required}
                      related={related}
                      t={t}
                      payroll={isPayroll}
                      workers={isWorkers}
                      onChange={(value) => setField(field, value)}
                    />
                  )
                })}
              </div>

              {config.endpoint === '/workers' && !editing && (
                <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                  {t('workersPage.codeNotice', { code: 'GRA-MIN-001' })}
                </p>
              )}

              {config.endpoint === '/payroll' && !editing && (
                <div className={`mt-4 rounded-md border p-4 text-sm ${payrollGuidance?.error ? 'border-red-200 bg-red-50 text-red-800' : 'border-blue-200 bg-blue-50 text-blue-950'}`}>
                  {payrollGuidance?.error ? <p>{payrollGuidance.error === 'Could not load payroll date guidance.' ? t('payrollPage.guidanceLoadFailed') : payrollGuidance.error}</p> : !payrollGuidance ? <p>{t('payrollPage.checkingGuidance')}</p> : <>
                    <p className="font-semibold">{t('payrollPage.dateReminder')}</p>
                    <p className="mt-1">{payrollGuidanceMessage(payrollGuidance, t)}</p>
                    {payrollGuidance.last_calculated_period && <p className="mt-2 font-medium">{t('payrollPage.lastCalculated', { start: payrollGuidance.last_calculated_period.start_date, end: payrollGuidance.last_calculated_period.end_date })}</p>}
                    {payrollGuidance.suggested_period && <p className="mt-1 font-medium">{t('payrollPage.nextValid', { start: payrollGuidance.suggested_period.start_date, end: payrollGuidance.suggested_period.end_date })} {t('payrollPage.nextValidNote')}</p>}
                    <p className="mt-2 text-xs">{t('payrollPage.formulaNote')}</p>
                  </>}
                </div>
              )}

              {config.endpoint === '/advances' && form.employee_id && !editing && (
                <div className="mt-4 rounded-md border border-cyan-200 bg-cyan-50 p-4 text-sm text-cyan-950">
                  {advanceEligibility?.error ? (
                    <p>{advanceEligibility.error}</p>
                  ) : !advanceEligibility ? (
                    <p>Calculating attendance-based advance eligibility…</p>
                  ) : (
                    <>
                      <p className="font-semibold">{advanceEligibility.payment_type === 'FLEXIBLE_DAILY' ? 'Flexible-work advance balance' : 'Attendance-based advance balance'}</p>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-cyan-900">
                        <span>Worked days: {advanceEligibility.worked_days}</span>
                        <span>Earned: {Number(advanceEligibility.earned_amount || 0).toLocaleString()} RWF</span>
                        <span>Allowed (50%): {Number(advanceEligibility.allowed_advance || 0).toLocaleString()} RWF</span>
                        <span>Still available: {Number(advanceEligibility.remaining_allowed_advance || 0).toLocaleString()} RWF</span>
                        {advanceEligibility.paid_through_date && <span className="col-span-2">Previous payroll calculated through: {advanceEligibility.paid_through_date}</span>}
                      </div>
                      <div className="mt-3 rounded border border-cyan-200 bg-white/70 p-3 text-xs">
                        <p><strong>Last advance:</strong> {advanceEligibility.last_advance ? `${formatDate(advanceEligibility.last_advance.request_date || advanceEligibility.last_advance.created_at)} · ${Number(advanceEligibility.last_advance.amount || 0).toLocaleString()} RWF · ${advanceEligibility.last_advance.payment_status || advanceEligibility.last_advance.status}` : 'No previous advance recorded.'}</p>
                        <p className={`mt-1 font-semibold ${advanceEligibility.next_advance?.available_now ? 'text-emerald-700' : 'text-amber-800'}`}><strong>Next advance:</strong> {advanceEligibility.next_advance?.message || `Available after ${advanceEligibility.worked_days_remaining || 0} more worked day(s).`}</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:opacity-60"
              >
                {editing ? <Save size={16} /> : <Plus size={16} />}
                {saving ? (isPayroll ? t('payrollPage.saving') : isWorkers ? t('workersPage.saving') : 'Saving...') : editing ? (isPayroll ? t('payrollPage.save') : isWorkers ? t('workersPage.save') : 'Save Changes') : visibleLabel(config.createLabel)}
              </button>

              {config.endpoint === '/advances' && !editing && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="text-sm font-semibold text-blue-950">Generate allowed advances for all workers</p>
                  <p className="mt-1 text-xs text-blue-800">Creates only each eligible fixed worker’s allowed 50% first-week advance. Flexible workers are paid through their separate weekly payroll.</p>
                  <button type="button" disabled={advanceBatchSaving || saving} onClick={generateAdvancesForAll} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-blue-700 bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60">
                    <Users size={16} />
                    {advanceBatchSaving ? 'Checking worker eligibility…' : 'Generate advances for all eligible workers'}
                  </button>
                  {advanceBatchResult && <div className="mt-3 space-y-2 text-xs"><p className="font-semibold text-blue-950">Requested: {advanceBatchResult.requested?.length || 0} · Not eligible: {advanceBatchResult.skipped?.length || 0} · Failed: {advanceBatchResult.failed?.length || 0}</p>{(advanceBatchResult.skipped?.length > 0 || advanceBatchResult.failed?.length > 0) && <ul className="max-h-32 space-y-1 overflow-y-auto rounded border border-amber-200 bg-amber-50 p-2 text-amber-900">{[...(advanceBatchResult.skipped || []), ...(advanceBatchResult.failed || [])].map((row) => <li key={row.employee_id}><strong>{row.employee_code} {row.employee_name}:</strong> {row.reason}</li>)}</ul>}</div>}
                </div>
              )}

              {config.endpoint === '/payroll' && !editing && form.payroll_frequency === 'BIWEEKLY' && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-3">
                  <p className="text-sm font-semibold text-blue-950">{t('payrollPage.batchTitle')}</p>
                  <p className="mt-1 text-xs text-blue-800">{t('payrollPage.batchDescription')}</p>
                  <button type="button" disabled={batchSaving || saving} onClick={generatePayrollForAll} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-blue-700 bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60">
                    <Users size={16} />
                    {batchSaving ? t('payrollPage.calculatingWorkers') : t('payrollPage.generateAllWorkers')}
                  </button>
                  {batchResult && <div className="mt-3 space-y-2 text-xs"><p className="font-semibold text-blue-950">{t('payrollPage.generated', { count: batchResult.generated?.length || 0 })} · {t('payrollPage.skipped', { count: batchResult.skipped?.length || 0 })} · {t('payrollPage.needsAttention', { count: batchResult.failed?.length || 0 })}</p>{batchResult.failed?.length > 0 && <ul className="max-h-32 space-y-1 overflow-y-auto rounded border border-red-200 bg-red-50 p-2 text-red-800">{batchResult.failed.map((row) => <li key={row.employee_id}><strong>{row.employee_code} {row.employee_name}:</strong> {row.reason}</li>)}</ul>}</div>}
                </div>
              )}

              {config.endpoint === '/payroll' && !editing && form.payroll_frequency === 'BIWEEKLY' && (
                <div className="mt-3 rounded-lg border border-cyan-200 bg-cyan-50 p-3">
                  <p className="text-sm font-semibold text-cyan-950">{t('payrollPage.flexibleTitle')}</p>
                  <p className="mt-1 text-xs text-cyan-800">{t('payrollPage.flexibleDescription')}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="text-xs font-semibold text-cyan-900">{t('payrollPage.weeklyStart')}<input required type="date" value={flexiblePayrollPeriod.start} onChange={(event) => setFlexiblePayrollPeriod((current) => ({ ...current, start: event.target.value }))} className="mt-1 w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm text-slate-900" /></label><label className="text-xs font-semibold text-cyan-900">{t('payrollPage.weeklyEnd')}<input required type="date" value={flexiblePayrollPeriod.end} onChange={(event) => setFlexiblePayrollPeriod((current) => ({ ...current, end: event.target.value }))} className="mt-1 w-full rounded-md border border-cyan-200 bg-white px-3 py-2 text-sm text-slate-900" /></label></div>
                  <button type="button" disabled={batchSaving || saving} onClick={generateFlexibleWeeklyPayroll} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-cyan-700 bg-white px-4 py-2.5 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-100 disabled:cursor-not-allowed disabled:opacity-60"><Users size={16} />{batchSaving ? t('payrollPage.calculatingFlexible') : t('payrollPage.generateFlexible')}</button>
                </div>
              )}
            </form>
          )}

          <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{isPayroll ? t('payrollPage.tableData') : isWorkers ? t('workersPage.tableData') : `${config.title} Data`}</h2>
                <p className="text-sm text-slate-500">{isPayroll ? t('payrollPage.recordsFound', { count: filteredItems.length }) : isWorkers ? t('workersPage.recordsFound', { count: filteredItems.length }) : `${filteredItems.length} records found`}</p>
              </div>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={isPayroll ? t('payrollPage.searchPlaceholder') : isWorkers ? t('workersPage.searchPlaceholder') : `Search ${config.title.toLowerCase()}...`}
                className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-amber-400 md:w-72"
              />
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <p className="p-5 text-sm text-slate-500">{isPayroll ? t('payrollPage.loading') : isWorkers ? t('workersPage.loading') : 'Loading...'}</p>
              ) : filteredItems.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">{isPayroll ? t('payrollPage.noRecords') : isWorkers ? t('workersPage.noRecords') : 'No records available.'}</p>
              ) : resource === 'payrolls' ? (
                <PayrollPeriodTables
                  items={filteredItems}
                  config={config}
                  user={user}
                  t={t}
                  runAction={runAction}
                  deleteItem={deleteItem}
                  canCreateResource={canCreateResource}
                />
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      {config.columns.map(([label]) => (
                        <th key={label} className="px-4 py-3 font-semibold">{isWorkers ? workerLabel(label, t) : label}</th>
                      ))}
                      <th className="px-4 py-3 text-right font-semibold">{isWorkers ? t('workersPage.actions') : 'Actions'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedItems.map((item, itemIndex) => (
                      <tr key={rowKey(item, config.idKey, itemIndex)} className="transition hover:bg-slate-50/70">
                        {config.columns.map(([label, render]) => (
                          <td key={label} className="px-4 py-3 text-slate-700">{isWorkers ? workerCell(label, item, render, t) : render(item)}</td>
                        ))}
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            {(config.actions || [])
                              .filter((action) => !action.roles || action.roles.includes(user?.role_name))
                              .filter((action) => !action.show || action.show(item))
                              .map((action) => {
                              const ActionIcon = action.icon
                              return (
                                <button
                                  key={action.label}
                                  type="button"
                                  onClick={() => runAction(action, item)}
                                  title={action.label}
                                  className="rounded-md p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                >
                                  <ActionIcon size={16} />
                                </button>
                              )
                            })}
                            {canCreateResource && !config.noEdit && (!config.editShow || config.editShow(item)) && (
                              <button
                                type="button"
                                onClick={() => beginEdit(item)}
                                className="rounded-md p-2 text-slate-400 transition hover:bg-cyan-50 hover:text-cyan-700"
                                aria-label={isWorkers ? t('workersPage.edit') : 'Edit'}
                                title={isWorkers ? t('workersPage.edit') : 'Edit'}
                              >
                                <Pencil size={16} />
                              </button>
                            )}
                            {canCreateResource && (
                              <button
                                type="button"
                                onClick={() => deleteItem(item)}
                                className="rounded-md p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                aria-label={isWorkers ? t('workersPage.remove') : 'Remove'}
                                title={isWorkers ? t('workersPage.remove') : 'Remove'}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {!loading && resource !== 'payrolls' && filteredItems.length > pageSize && (
              <div className="flex flex-col gap-3 border-t border-slate-200 p-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                <span>
                  {isWorkers ? t('workersPage.pageOf', { page, pages: totalPages }) : `Page ${page} of ${totalPages}`}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    className="rounded-md border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-50"
                  >
                    {isWorkers ? t('workersPage.previous') : 'Previous'}
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    className="rounded-md border border-slate-200 px-3 py-1.5 font-semibold disabled:opacity-50"
                  >
                    {isWorkers ? t('workersPage.next') : 'Next'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        {reportDetail && <ReportSnapshotModal report={reportDetail} onClose={() => setReportDetail(null)} />}
      </div>
    </main>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      {layoutWithSidebar && <AppSidebar />}
      {content}
    </div>
  )
}

function Field({ label, type, value, onChange, required, related, t, payroll = false, workers = false }) {
  if (type === 'paymenttype') return <label className="block md:col-span-2 lg:col-span-1"><span className="mb-1 block text-sm font-medium text-slate-700">{label}</span><select value={value || 'FIXED_DAILY'} onChange={(event) => onChange(event.target.value)} className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"><option value="FIXED_DAILY">{workers ? t('workersPage.fixedPayment') : 'Permanent worker — fixed daily rate'}</option><option value="FLEXIBLE_DAILY">{workers ? t('workersPage.flexiblePayment') : 'Flexible worker — rate entered for each worked day'}</option></select></label>
  if (type === 'textarea') {
    return (
      <label className="block md:col-span-2 lg:col-span-1">
        <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
        <textarea
          value={value ?? ''}
          required={required}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
          className="w-full resize-none rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-amber-400"
        />
      </label>
    )
  }

  if (type === 'company') return <SelectField label={label} value={value} onChange={onChange} required={required} options={related.companies} idKey="company_id" labelKey="company_name" t={t} placeholder={workers ? t('workersPage.selectCompany') : undefined} />
  if (type === 'position') return <SelectField label={label} value={value} onChange={onChange} required={required} options={related.positions} idKey="position_id" labelKey="position_name" t={t} placeholder={workers ? t('workersPage.selectPosition') : undefined} />
  if (type === 'manager') return <SelectField label={label} value={value} onChange={onChange} required={required} options={related.managers} idKey="user_id" labelKey={(item) => `${item.employees?.first_name || ''} ${item.employees?.last_name || ''}`.trim() || item.username} t={t} placeholder={workers ? t('workersPage.selectManager') : undefined} />
  if (type === 'employee') return <SelectField label={label} value={value} onChange={onChange} required={required} options={related.employees} idKey="employee_id" labelKey={(item) => `${item.employee_code || ''} ${item.first_name || ''} ${item.last_name || ''}`.trim()} t={t} payroll={payroll} />
  if (type === 'gender') {
    return (
      <SelectBase label={label} value={value} onChange={onChange} required={required}>
        <option value="">{workers ? t('workersPage.selectGender') : 'Select gender'}</option>
        <option value="MALE">{workers ? t('workersPage.male') : 'Male'}</option>
        <option value="FEMALE">{workers ? t('workersPage.female') : 'Female'}</option>
      </SelectBase>
    )
  }

  if (type === 'yesno') {
    return (
      <SelectBase label={label} value={value ? 'YES' : 'NO'} onChange={(selected) => onChange(selected === 'YES')} required={required}>
        <option value="YES">{workers ? t('common.yes') : 'Yes'}</option>
        <option value="NO">{workers ? t('common.no') : 'No'}</option>
      </SelectBase>
    )
  }

  if (type === 'frequency') {
    return (
      <SelectBase label={label} value={value} onChange={onChange} required={required}>
        <option value="BIWEEKLY">{payroll ? t('payrollPage.biweeklyFrequency') : 'Biweekly (14 days)'}</option>
        <option value="MONTHLY">{payroll ? t('payrollPage.monthlyFrequency') : 'Monthly'}</option>
      </SelectBase>
    )
  }

  if (type === 'reporttype') {
    return (
      <SelectBase label={label} value={value} onChange={onChange} required={required}>
        <option value="DAILY">Daily</option>
        <option value="WEEKLY">Weekly (Monday to Sunday)</option>
        <option value="MONTHLY">Monthly (calendar month)</option>
        <option value="YEARLY">Yearly (calendar year)</option>
        <option value="CUSTOM">Custom date range</option>
      </SelectBase>
    )
  }

  if (type === 'reportpreset') {
    return (
      <SelectBase label={label} value={value} onChange={onChange} required={required}>
        <option value="">Choose manually / no preset</option>
        <option value="1">Previous 1 complete week</option>
        <option value="2">Previous 2 complete weeks</option>
        <option value="3">Previous 3 complete weeks</option>
      </SelectBase>
    )
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <input
        type={type}
        value={value ?? ''}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-amber-400"
      />
    </label>
  )
}

function SelectField({ label, value, onChange, required, options, idKey, labelKey, t, payroll = false, placeholder }) {
  return (
    <SelectBase label={label} value={value} onChange={onChange} required={required}>
      <option value="">{placeholder || (payroll ? t('payrollPage.chooseEmployee') : `Select ${label.toLowerCase()}`)}</option>
      {options.map((item, index) => (
        <option key={`${item[idKey] ?? 'option'}-${index}`} value={item[idKey] ?? ''}>
          {typeof labelKey === 'function' ? labelKey(item) : item[labelKey]}
        </option>
      ))}
    </SelectBase>
  )
}

function SelectBase({ label, value, onChange, required, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <select
        value={value ?? ''}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-400"
      >
        {children}
      </select>
    </label>
  )
}

function asArray(response) {
  const data = response?.data?.data ?? response?.data ?? response
  return Array.isArray(data) ? data : []
}

function rowKey(item, idKey, index) {
  return `${item?.[idKey] ?? item?.id ?? 'row'}-${index}`
}

function employeeName(item) {
  const employee = item.employees || item.employee || item
  return [employee?.first_name, employee?.last_name].filter(Boolean).join(' ') || '-'
}

function reportSummary(item) {
  if (!item?.daily_summary) return {}
  if (typeof item.daily_summary === 'object') return item.daily_summary
  try { return JSON.parse(item.daily_summary) } catch { return {} }
}

function ReportSnapshotModal({ report, onClose }) {
  const summary = reportSummary(report)
  const attendance = report.attendance_summary || {}
  const production = report.production_summary || {}
  const advances = report.advances_summary || {}
  const payroll = summary.payroll_summary || {}
  const consumptions = summary.worker_consumptions || {}
  const food = summary.food_supplies || {}
  const expenses = summary.expenses || {}
  const activity = summary.activity_rows || {}
  const amount = (value) => `${Number(value || 0).toLocaleString()} RWF`
  const period = report.report_type && report.period_start && report.period_end ? `${report.report_type}: ${report.period_start} to ${report.period_end}` : summary.report_period ? `${summary.report_period.type}: ${summary.report_period.start} to ${summary.report_period.end}` : report.report_date
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white shadow-2xl"><div className="sticky top-0 flex items-start justify-between border-b bg-white p-6"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Automatic Operations Report</p><h2 className="mt-1 text-2xl font-bold text-slate-900">{period}</h2><p className="mt-1 text-sm text-slate-500">Status: {report.status || 'DRAFT'} · detailed rows captured from this period</p></div><button onClick={onClose} className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={20}/></button></div><div className="grid gap-4 p-6 md:grid-cols-2"><SummarySection title="Attendance" rows={[['Workers', attendance.total_workers],['Present', attendance.present],['Absent', attendance.absent],['Hours worked', attendance.hours],['Overtime', attendance.overtime]]}/><SummarySection title="Production" rows={[['Production records', production.records],['Production expenses', amount(production.expenses)]]}/><SummarySection title="Advances" rows={[['Requests', advances.count],['Total requested', amount(advances.total)],['Paid advances', amount(advances.paid)]]}/><SummarySection title="Payroll" rows={[['Payroll records', payroll.count],['Net payroll', amount(payroll.net_salary)],['Advance deductions', amount(payroll.advance_deduction)],['Worker item deductions', amount(payroll.consumption_deduction)]]}/><SummarySection title="Worker items" rows={[['Items recorded', amount(consumptions.total)],['Already deducted', amount(consumptions.deducted)],['Outstanding balance', amount(consumptions.outstanding)] ]}/><SummarySection title="Expenses and materials" rows={[['Records', expenses.count],['Recorded value', amount(expenses.total)],['Paid value', amount(expenses.paid)] ]}/><SummarySection title="Food supplies" rows={[['Supply records', food.count],['Supply value', amount(food.total)],['Paid supplies', food.paid]]}/></div><div className="space-y-5 border-t p-6"><ActivityTable title="Attendance register" headers={['Date','Worker','Check in','Check out','Hours','Status']} rows={(activity.attendance || []).map((r) => [r.attendance_date, `${r.employees?.employee_code || ''} ${employeeName(r)}`, r.check_in || '-', r.check_out || '-', r.hours_worked || 0, r.attendance_status || '-'])}/><ActivityTable title="Production register" headers={['Date','Worker','Mineral','Quantity','Hours','Details']} rows={(activity.production || []).map((r) => [r.production_date, `${r.employees?.employee_code || ''} ${employeeName(r)}`, r.mineral_type || '-', `${r.quantity || 0} ${r.unit || ''}`, r.working_hours || 0, r.activity_details || r.remarks || '-'])}/><ActivityTable title="Advances register" headers={['Date','Worker','Requested','Paid','Balance','Status']} rows={(activity.advances || []).map((r) => [r.request_date, `${r.employees?.employee_code || ''} ${employeeName(r)}`, amount(r.amount), amount(r.amount_paid), amount(r.remaining_balance), `${r.status || '-'} / ${r.payment_status || '-'}`])}/><ActivityTable title="Payroll register" headers={['Period','Worker','Days','Gross','Advance','Items','Net','Status']} rows={(activity.payroll || []).map((r) => [`${r.payroll_period_start || '-'} to ${r.payroll_period_end || '-'}`, `${r.employees?.employee_code || ''} ${employeeName(r)}`, r.days_worked || 0, amount(r.basic_salary), amount(r.advance_deduction), amount(r.consumption_deduction), amount(r.net_salary), `${r.approval_status || '-'} / ${r.payment_status || '-'}`])}/><ActivityTable title="Expenses and material purchases" headers={['Date','Category','Item','Quantity','Total','Buyer','MTN number','Status']} rows={(activity.expenses || []).map((r) => [r.expense_date, r.expense_category, r.item_name, `${r.quantity} ${r.unit}`, amount(r.total_amount), r.buyer_name, r.buyer_phone, `${r.approval_status} / ${r.payment_status}`])}/><ActivityTable title="Worker items" headers={['Date','Worker','Item','Quantity','Total','Shopkeeper','Status']} rows={(activity.worker_consumptions || []).map((r) => [r.consumption_date, `${r.employees?.employee_code || ''} ${employeeName(r)}`, r.item_name, r.quantity, amount(r.total_amount), r.shopkeepers?.shopkeeper_name || '-', `${r.approval_status || '-'} / ${r.shopkeeper_payment_status || '-'}`])}/></div><div className="border-t p-6 text-right"><button onClick={onClose} className="rounded-md bg-slate-800 px-4 py-2 text-sm font-semibold text-white">Close</button></div></div></div>
}

function SummarySection({ title, rows }) {
  return <section className="rounded-lg border border-slate-200"><h3 className="border-b bg-slate-50 px-4 py-3 font-semibold text-slate-800">{title}</h3><dl className="divide-y divide-slate-100">{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between px-4 py-2.5 text-sm"><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-800">{value ?? 0}</dd></div>)}</dl></section>
}

function formatDate(value) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}


async function downloadPaymentReport() {
  const response = await api.get('/payments/report/download', {
    responseType: 'blob',
  })
  const url = window.URL.createObjectURL(new Blob([response.data]))
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', 'payment-report.csv')
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

function PayrollPeriodTables({ items, config, user, runAction, deleteItem, canCreateResource, t }) {
  const groups = Object.values(items.reduce((all, payroll) => {
    const period = payroll.payroll_frequency === 'BIWEEKLY'
      ? `${payroll.payroll_period_start} to ${payroll.payroll_period_end}`
      : `${payroll.payroll_month}/${payroll.payroll_year}`
    const key = `${payroll.payroll_frequency || 'MONTHLY'}-${period}`
    if (!all[key]) all[key] = { key, period, rows: [] }
    all[key].rows.push(payroll)
    return all
  }, {})).sort((a, b) => String(b.rows[0]?.payroll_period_end || b.rows[0]?.generated_at || '').localeCompare(String(a.rows[0]?.payroll_period_end || a.rows[0]?.generated_at || '')))

  const totals = (rows) => rows.reduce((sum, row) => ({
    days: sum.days + Number(row.days_worked || 0),
    gross: sum.gross + Number(row.basic_salary || 0),
    advances: sum.advances + Number(row.advance_deduction || 0),
    consumptions: sum.consumptions + Number(row.consumption_deduction || 0),
    net: sum.net + Number(row.net_salary || 0),
  }), { days: 0, gross: 0, advances: 0, consumptions: 0, net: 0 })

  return (
    <div className="space-y-6 p-5">
      {groups.map((group) => {
        const total = totals(group.rows)
        return (
          <section key={group.key} className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100 bg-blue-50 px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">{t('payrollPage.periodLabel')}</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{payrollPeriodLabel(group.rows[0], t)}</h3>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-800 ring-1 ring-blue-200">
                {t(group.rows.length === 1 ? 'payrollPage.workerCountOne' : 'payrollPage.workerCountMany', { count: group.rows.length })}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    {config.columns.map(([label]) => <th key={label} className="px-4 py-3 font-semibold">{payrollLabel(label, t)}</th>)}
                    <th className="px-4 py-3 text-right font-semibold">{t('payrollPage.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {group.rows.map((item, index) => (
                    <tr key={rowKey(item, config.idKey, index)} className="transition hover:bg-slate-50/70">
                      {config.columns.map(([label, render]) => (
                        <td key={label} className="px-4 py-3 text-slate-700">
                          {label === 'Period' ? payrollPeriodLabel(item, t) : label === 'Days' ? `${item.days_worked ?? 0} ${t('payrollPage.workedDays')}` : label === 'Approval' ? statusBadge(item.approval_status || 'GENERATED', t, true) : label === 'Payment' ? statusBadge(item.payment_status || 'GENERATED', t, true) : render(item)}
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {(config.actions || []).filter((action) => !action.roles || action.roles.includes(user?.role_name)).filter((action) => !action.show || action.show(item)).map((action) => {
                            const ActionIcon = action.icon
                            const label = payrollLabel(action.label, t)
                            return <button key={action.label} type="button" onClick={() => runAction(action, item)} title={label} aria-label={label} className="rounded-md p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"><ActionIcon size={16} /></button>
                          })}
                          {canCreateResource && <button type="button" onClick={() => deleteItem(item)} className="rounded-md p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label={t('payrollPage.remove')} title={t('payrollPage.remove')}><Trash2 size={16} /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-blue-200 bg-blue-50 text-sm font-bold text-blue-950">
                  <tr>
                    <td className="px-4 py-3">{t('payrollPage.periodTotal')}</td>
                    <td className="px-4 py-3">{payrollPeriodLabel(group.rows[0], t)}</td>
                    <td className="px-4 py-3">{t(total.days === 1 ? 'payrollPage.dayCountOne' : 'payrollPage.dayCountMany', { count: total.days })}</td>
                    <td className="px-4 py-3">—</td>
                    <td className="px-4 py-3">{total.gross.toLocaleString()} RWF</td>
                    <td className="px-4 py-3 text-red-700">−{total.advances.toLocaleString()} RWF</td>
                    <td className="px-4 py-3 text-amber-700">−{total.consumptions.toLocaleString()} RWF</td>
                    <td className="px-4 py-3 text-cyan-800">{total.net.toLocaleString()} RWF</td>
                    <td className="px-4 py-3">—</td><td className="px-4 py-3">—</td><td className="px-4 py-3">—</td><td className="px-4 py-3">—</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        )
      })}
    </div>
  )
}

function ActivityTable({ title, headers, rows }) {
  return <section className="overflow-hidden rounded-lg border border-slate-200"><h3 className="border-b bg-emerald-50 px-4 py-3 font-semibold text-slate-800">{title}</h3>{rows.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-100 text-left text-xs uppercase text-slate-600"><tr>{headers.map((header) => <th className="border-r border-slate-200 px-3 py-2 last:border-r-0" key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr className="border-t" key={index}>{row.map((value, cell) => <td className="border-r border-slate-100 px-3 py-2 align-top last:border-r-0" key={cell}>{value ?? '-'}</td>)}</tr>)}</tbody></table></div> : <p className="p-4 text-sm text-slate-500">No records in this period.</p>}</section>
}

function PaymentBatches({ managerId, onPaid }) {
  const [summary, setSummary] = useState({ payroll: [], advances: [], food: [], expenses: [], consumptions: [] })
  const [readiness, setReadiness] = useState(null)
  const [loading, setLoading] = useState(true)
  const [paying, setPaying] = useState('')
  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [payroll, advances, food, expenses, consumptions, paymentReadiness] = await Promise.all([
        api.get('/payroll'), api.get('/advances'), api.get('/food-supplies'), api.get('/operational-expenses'), api.get('/worker-consumptions'), api.get('/payments/readiness')
      ])
      setSummary({ payroll: asArray(payroll), advances: asArray(advances), food: asArray(food), expenses: asArray(expenses), consumptions: asArray(consumptions) })
      setReadiness(paymentReadiness.data?.data || null)
    } catch (error) { toast.error(error.response?.data?.message || 'Could not calculate the payment queue.') } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])
  const scoped = (rows) => managerId ? rows.filter((row) => (row.manager_user_id || row.employees?.manager_user_id) === managerId) : rows
  const queues = [
    { key: 'payroll', label: 'Approved payroll', rows: scoped(summary.payroll).filter((row) => row.approval_status === 'OWNER_APPROVED' && row.payment_status === 'APPROVED'), endpoint: '/payments/pay-all', amount: (row) => row.net_salary },
    { key: 'advances', label: 'Approved advances', rows: scoped(summary.advances).filter((row) => row.status === 'OWNER_APPROVED' && row.payment_status !== 'PAID'), endpoint: '/advance-approvals/pay-all', amount: (row) => row.remaining_balance ?? row.amount },
    { key: 'food', label: 'Approved food supplies', rows: scoped(summary.food).filter((row) => row.status === 'OWNER_APPROVED' && row.payment_status !== 'PAID'), endpoint: '/food-supplies/pay-all', amount: (row) => row.total_amount },
    { key: 'expenses', label: 'Approved expenses & materials', rows: scoped(summary.expenses).filter((row) => row.approval_status === 'OWNER_APPROVED' && row.payment_status !== 'PAID' && row.payment_method !== 'EXTERNAL_RECORDED'), endpoint: '/operational-expenses/pay-all', amount: (row) => row.total_amount },
    { key: 'consumptions', label: 'Approved shopkeeper payments', rows: scoped(summary.consumptions).filter((row) => row.approval_status === 'OWNER_APPROVED' && row.shopkeeper_payment_status !== 'PAID'), endpoint: '/worker-consumptions/pay-all', amount: (row) => row.total_amount },
  ]
  const pay = async (queue) => {
    const total = queue.rows.reduce((sum, row) => sum + Number(queue.amount(row) || 0), 0)
    if (!queue.rows.length) return
    if (!window.confirm(`Pay ${queue.rows.length} ${queue.label.toLowerCase()} totaling ${total.toLocaleString()} RWF?`)) return
    setPaying(queue.key)
    try { const result = await api.post(queue.endpoint, managerId ? { manager_user_id: managerId } : {}); const data = result.data?.data || {}; toast.success(`${queue.label}: ${data.paid ?? data.employees ?? 0} paid.`); await load(); onPaid?.() } catch (error) { toast.error(error.response?.data?.message || 'Bulk payment failed.') } finally { setPaying('') }
  }

  return <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-5"><div><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Owner payment center</p><h2 className="mt-1 text-xl font-bold text-slate-900">Ready-to-pay totals</h2><p className="mt-1 text-sm text-slate-600">Only owner-approved records are included. Shopkeeper payments use each shopkeeper’s saved phone number.</p></div>{readiness && <div className={`mt-4 rounded-lg border p-3 text-sm ${readiness.live_payments_enabled ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}><strong>Payment provider: {readiness.provider}</strong> — {readiness.message}</div>}{loading ? <p className="mt-4 text-sm text-slate-500">Calculating payable totals…</p> : <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{queues.map((queue) => { const total = queue.rows.reduce((sum, row) => sum + Number(queue.amount(row) || 0), 0); return <article key={queue.key} className="rounded-lg border border-white bg-white p-4 shadow-sm"><p className="text-sm font-semibold text-slate-700">{queue.label}</p><p className="mt-2 text-2xl font-bold text-blue-700">{total.toLocaleString()} RWF</p><p className="mt-1 text-xs text-slate-500">{queue.rows.length} record{queue.rows.length === 1 ? '' : 's'} ready</p><button disabled={!queue.rows.length || Boolean(paying)} onClick={() => pay(queue)} className="mt-4 w-full rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300">{paying === queue.key ? 'Paying…' : `Pay all ${queue.label.toLowerCase()}`}</button></article> })}</div>}</section>
}

function statusBadge(value, t, translatePayroll = false) {
  const status = String(value || '-')
  const tone = status.includes('PAID')
    ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
    : status.includes('FAILED')
      ? 'bg-red-50 text-red-700 ring-red-100'
      : status.includes('APPROVED') || status.includes('READY')
        ? 'bg-cyan-50 text-cyan-700 ring-cyan-100'
        : status.includes('PROCESSING')
          ? 'bg-amber-50 text-amber-700 ring-amber-100'
          : 'bg-slate-100 text-slate-700 ring-slate-200'

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${tone}`}>
      {translatePayroll && payrollStatusKeys[status] ? t(`payrollPage.${payrollStatusKeys[status]}`) : status.replaceAll('_', ' ')}
    </span>
  )
}

function singular(value) {
  if (value === 'Companies') return 'Company'
  if (value.endsWith('ies')) return value.slice(0, -3) + 'y'
  if (value.endsWith('s')) return value.slice(0, -1)
  return value
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
