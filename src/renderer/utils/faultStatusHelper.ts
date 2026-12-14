import { FaultStatus, MaintenanceDestination } from '../../types';

export interface StatusOption {
  value: FaultStatus;
  label: string;
  shortLabel: string;
}

export function getStatusOptionsForDestination(destination: MaintenanceDestination = 'internal'): StatusOption[] {
  if (destination === 'hospital_workshop') {
    return [
      {
        value: 'out_for_repair',
        label: '📤 تم الخروج والتحويل لورشة النظم',
        shortLabel: 'خرج لورشة النظم',
      },
      {
        value: 'returned_repaired',
        label: '✅ تمت العودة من ورشة النظم (تم الإصلاح)',
        shortLabel: 'عائد - تم الإصلاح',
      },
      {
        value: 'returned_unrepaired',
        label: '⚠️ تمت العودة من ورشة النظم (تعذر الإصلاح)',
        shortLabel: 'عائد - تعذر الإصلاح',
      },
      {
        value: 'pending',
        label: '⏳ في انتظار التحويل لورشة النظم',
        shortLabel: 'في انتظار الإرسال',
      },
    ];
  }

  if (destination === 'external_repair') {
    return [
      {
        value: 'out_for_repair',
        label: '🚚 تم الخروج للصيانة الخارجية',
        shortLabel: 'خرج للصيانة الخارجية',
      },
      {
        value: 'returned_repaired',
        label: '✅ تمت العودة (تم الإصلاح بنجاح)',
        shortLabel: 'عائد - تم الإصلاح',
      },
      {
        value: 'returned_unrepaired',
        label: '⚠️ تمت العودة (تعذر الإصلاح بالخارج)',
        shortLabel: 'عائد - تعذر الإصلاح',
      },
      {
        value: 'pending',
        label: '⏳ في انتظار إذن الخروج والتسليم',
        shortLabel: 'في انتظار الخروج',
      },
    ];
  }

  // Internal desk / Systems
  return [
    {
      value: 'in_progress',
      label: '⚙️ قيد الفحص والإصلاح بالنظم',
      shortLabel: 'قيد الفحص والإصلاح',
    },
    {
      value: 'pending',
      label: '⏳ في الانتظار بالنظم',
      shortLabel: 'في الانتظار',
    },
    {
      value: 'completed',
      label: '✅ تم الإصلاح وجاهز للتسليم',
      shortLabel: 'تم الإصلاح وجاهز',
    },
  ];
}

export function getDefaultStatusForDestination(destination: MaintenanceDestination = 'internal'): FaultStatus {
  if (destination === 'hospital_workshop') return 'out_for_repair';
  if (destination === 'external_repair') return 'out_for_repair';
  return 'in_progress';
}

export function getFaultStatusText(status: FaultStatus, destination: MaintenanceDestination = 'internal'): string {
  if (destination === 'hospital_workshop') {
    switch (status) {
      case 'out_for_repair':
      case 'in_progress':
        return 'تم الخروج لورشة النظم';
      case 'returned_repaired':
      case 'completed':
        return 'تمت العودة (تم الإصلاح)';
      case 'returned_unrepaired':
        return 'تمت العودة (تعذر الإصلاح)';
      case 'pending':
        return 'في انتظار التحويل لورشة النظم';
      default:
        return status;
    }
  }

  if (destination === 'external_repair') {
    switch (status) {
      case 'out_for_repair':
      case 'in_progress':
        return 'تم الخروج للصيانة الخارجية';
      case 'returned_repaired':
      case 'completed':
        return 'تمت العودة (تم الإصلاح بنجاح)';
      case 'returned_unrepaired':
        return 'تمت العودة (تعذر الإصلاح بالخارج)';
      case 'pending':
        return 'في انتظار الخروج والتسليم';
      default:
        return status;
    }
  }

  // Internal
  switch (status) {
    case 'in_progress':
    case 'out_for_repair':
      return 'قيد الفحص والإصلاح';
    case 'pending':
      return 'في الانتظار';
    case 'completed':
    case 'returned_repaired':
      return 'تم الإصلاح وجاهز';
    case 'returned_unrepaired':
      return 'تعذر الإصلاح';
    default:
      return status;
  }
}

export function getFaultStatusBadgeClass(status: FaultStatus, destination: MaintenanceDestination = 'internal'): string {
  if (status === 'completed' || status === 'returned_repaired') {
    return 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70';
  }
  if (status === 'returned_unrepaired') {
    return 'bg-rose-950/80 text-rose-300 border-rose-800/80';
  }
  if (status === 'out_for_repair') {
    return destination === 'hospital_workshop'
      ? 'bg-purple-950/70 text-purple-300 border-purple-800/70'
      : 'bg-cyan-950/70 text-cyan-300 border-cyan-800/70';
  }
  if (status === 'in_progress') {
    return 'bg-amber-950/70 text-amber-300 border-amber-800/70';
  }
  // pending
  return 'bg-slate-900 text-slate-300 border-slate-700';
}

