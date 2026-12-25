/** Mode pilih di Tugas: bilahnya menggantikan navbar DAN tombol tambah; isinya boolean `covered`. */
export const NAV_COVERED_EVENT = 'kawal_navCovered';

/** Membuka menu tombol tambah dari dalam layar. */
export const OPEN_ADD_MENU_EVENT = 'kawal_openAddMenu';

/** Membuka form tambah (`schedule`, `task`, ...), atau menjelaskan bahwa mata kuliah harus ada dulu. */
export const ADD_ACTION_EVENT = 'kawal_addAction';

/** Tugas dicatat atau dicentang dari widget saat app di latar belakang; layar yang terbuka membaca ulang datanya. */
export const WIDGET_DONE_EVENT = 'kawal_widgetDone';
