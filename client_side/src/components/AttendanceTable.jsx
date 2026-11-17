import {
    Eye,
    Pencil,
    Trash2,
    LogOut
} from "lucide-react";
import { useLanguage } from '../context/LanguageContext';

const statusTranslationKeys = {
    PRESENT: 'status.present',
    ABSENT: 'status.absent',
    LATE: 'status.late',
    LEAVE: 'status.leave',
    SICK: 'attendancePage.sick',
    HOLIDAY: 'attendancePage.holiday'
};

export default function AttendanceTable({

    attendances,

    onView,

    onEdit,

    onDelete,

    canManage = true,
    canDelete = false,
    onCheckOut

}) {

    const { t } = useLanguage();
    const safeAttendances = Array.isArray(attendances) ? attendances : [];

    if (!safeAttendances.length) {

        return (

            <div className="py-20 text-center">

                <h3 className="text-xl font-semibold text-slate-800">

                    {t('attendancePage.emptyTableTitle')}

                </h3>

                <p className="mt-2 text-slate-500">

                    {t('attendancePage.emptyTableDescription')}

                </p>

            </div>

        );

    }

    return (

        <div className="overflow-x-auto">

            <table className="w-full">

                <thead>

                    <tr className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.employee')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('common.date')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.checkIn')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.checkOut')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.recordedHours')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.workedValueColumn')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.overtime')}

                        </th>

                        <th className="px-5 py-4 text-left font-semibold">

                            {t('attendancePage.statusLabel')}

                        </th>

                        <th className="px-5 py-4 text-center font-semibold">

                            {t('attendancePage.actions')}

                        </th>

                    </tr>

                </thead>

                <tbody>

                    {safeAttendances.map((attendance) => (

                        <tr

                            key={attendance.attendance_id}

                            className="border-b border-slate-100 transition hover:bg-slate-50/70"

                        >

                            <td className="py-4 px-5">

                                <div>

                                    <div className="font-semibold text-slate-800">

                                        {attendance.employees.first_name}{" "}

                                        {attendance.employees.last_name}

                                    </div>

                                    <div className="mt-1 text-xs text-slate-500">

                                        {

                                            attendance.employees.employee_code

                                        }

                                    </div>

                                </div>

                            </td>

                            <td className="px-5 py-4 text-slate-600">

                                {attendance.attendance_date}

                            </td>

                            <td className="px-5 py-4 text-slate-600">

                                {attendance.check_in || "--"}

                            </td>

                            <td className="px-5 py-4 text-slate-600">

                                {attendance.check_out || "--"}

                            </td>

                            <td className="px-5 py-4 text-slate-600">

                                {attendance.hours_worked || 0} {t('attendancePage.hours')}

                            </td>

                            <td className="px-5 py-4 font-semibold text-emerald-700">

                                {['PRESENT', 'LATE'].includes(attendance.attendance_status)
                                    ? `${Number(attendance.applied_daily_rate ?? attendance?.employees?.daily_rate ?? 0).toLocaleString()} RWF`
                                    : '0 RWF'}

                            </td>

                            <td className="px-5 py-4 text-slate-600">

                                {attendance.overtime_hours || 0} hrs

                            </td>

                            <td className="py-4 px-5">

                                <span
                                    className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                                        attendance.attendance_status ===
                                        "PRESENT"
                                            ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                                            : attendance.attendance_status ===
                                              "ABSENT"
                                            ? "bg-red-50 text-red-700 ring-red-100"
                                            : attendance.attendance_status ===
                                              "LATE"
                                            ? "bg-amber-50 text-amber-700 ring-amber-100"
                                            : attendance.attendance_status ===
                                              "LEAVE"
                                            ? "bg-cyan-50 text-cyan-700 ring-cyan-100"
                                            : attendance.attendance_status ===
                                              "SICK"
                                            ? "bg-slate-100 text-slate-700 ring-slate-200"
                                            : attendance.attendance_status ===
                                              "HOLIDAY"
                                            ? "bg-cyan-50 text-cyan-700 ring-cyan-100"
                                            : "bg-slate-100 text-slate-700 ring-slate-200"
                                    }`}
                                >
                                    {statusTranslationKeys[attendance.attendance_status] ? t(statusTranslationKeys[attendance.attendance_status]) : attendance.attendance_status}
                                </span>

                            </td>

                            <td className="py-4 px-5">

                                <div className="flex justify-center gap-2">

                                    <button

                                        onClick={() =>
                                            onView(attendance)
                                        }

                                        title={t('attendancePage.viewRecord')}
                                        aria-label={t('attendancePage.viewRecord')}

                                        className="rounded-md p-2 text-slate-400 transition hover:bg-cyan-50 hover:text-cyan-700"

                                    >

                                        <Eye size={18} />

                                    </button>

                                    {canManage && (
                                        <>
                                            {attendance.attendance_status === "PRESENT" && attendance.check_in && !attendance.check_out && (
                                                <button
                                                    onClick={() => onCheckOut?.(attendance)}
                                                    title={t('attendancePage.checkOutWorker')}
                                                    aria-label={t('attendancePage.checkOutWorker')}
                                                    className="rounded-md p-2 text-slate-400 transition hover:bg-emerald-50 hover:text-emerald-700"
                                                >
                                                    <LogOut size={18} />
                                                </button>
                                            )}
                                            <button

                                                onClick={() =>
                                                    onEdit(attendance)
                                                }

                                                title={t('attendancePage.requestCorrection')}
                                                aria-label={t('attendancePage.requestCorrection')}

                                                className="rounded-md p-2 text-slate-400 transition hover:bg-amber-50 hover:text-amber-700"

                                            >

                                                <Pencil size={18} />

                                            </button>

                                            {canDelete && <button

                                                onClick={() =>
                                                    onDelete(attendance)
                                                }

                                                title={t('attendancePage.deleteRecord')}
                                                aria-label={t('attendancePage.deleteRecord')}

                                                className="rounded-md p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"

                                            >

                                                <Trash2 size={18} />

                                            </button>}
                                        </>
                                    )}

                                </div>

                            </td>

                        </tr>

                    ))}

                </tbody>

                <tfoot>
                    <tr className="border-t-2 border-blue-100 bg-blue-50 text-sm font-bold text-slate-800">
                        <td colSpan="4" className="px-5 py-4">{t('attendancePage.selectedTotals')}</td>
                        <td className="px-5 py-4">{safeAttendances.reduce((sum, row) => sum + Number(row.hours_worked || 0), 0).toFixed(1)} {t('attendancePage.hours')}</td>
                        <td className="px-5 py-4 text-emerald-800">{safeAttendances.filter((row) => ['PRESENT', 'LATE'].includes(row.attendance_status)).reduce((sum, row) => sum + Number(row.applied_daily_rate ?? row?.employees?.daily_rate ?? 0), 0).toLocaleString()} RWF</td>
                        <td className="px-5 py-4">{safeAttendances.reduce((sum, row) => sum + Number(row.overtime_hours || 0), 0).toFixed(1)} {t('attendancePage.hours')}</td>
                        <td className="px-5 py-4">—</td>
                        <td className="px-5 py-4">—</td>
                    </tr>
                </tfoot>

            </table>

        </div>

    );

}
