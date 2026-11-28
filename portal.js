// Pollan Academy portal: parents see their child's attendance, teachers take
// attendance, the admin manages accounts, classes and students.
// Data lives in Supabase. Row Level Security on the database decides who can
// see or change what; this page only shows what the database allows.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://tdnhmpcyfnhgbnfgengk.supabase.co';
// Publishable key: meant to be public. It can only do what the security rules allow.
const SUPABASE_KEY = 'sb_publishable__AwIQp-2I9ihm8pLJ3Lakg_e8Yplq0x';
const EMAIL_DOMAIN = 'phone.pollan.invalid'; // logins are phone numbers; never emailed

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);
const app = document.getElementById('app');
const logoutBtn = document.getElementById('logout');

/* ------------------------------------------------------------------
   Text (Vietnamese first, English second)
   ------------------------------------------------------------------ */
const TEXT = {
  vi: {
    'portal.sub': 'Cổng thông tin', logout: 'Đăng xuất', loading: 'Đang tải…',
    backHome: '← Về trang chủ Pollan Academy', help: 'Cần giúp đỡ? Gọi hoặc nhắn Zalo',
    'auth.title': 'Cổng phụ huynh và giáo viên',
    'auth.lead': 'Phụ huynh xem điểm danh của con. Giáo viên điểm danh lớp mình dạy.',
    'auth.login': 'Đăng nhập', 'auth.signup': 'Tạo tài khoản',
    'auth.eyebrow': 'Cổng phụ huynh và giáo viên',
    'auth.heroTitle': 'Theo dõi việc học của con sau mỗi buổi học.',
    'auth.p1': 'Xem con có mặt, đi muộn hay vắng ở từng buổi',
    'auth.p2': 'Giáo viên điểm danh nhanh ngay trên điện thoại',
    'auth.p3': 'Chỉ người được trung tâm duyệt mới xem được',
    'auth.welcome': 'Chào mừng bạn trở lại', 'auth.welcomeSub': 'Đăng nhập bằng số điện thoại bạn đã đăng ký.',
    'auth.newTitle': 'Tạo tài khoản mới', 'auth.newSub': 'Dành cho phụ huynh và giáo viên của Pollan. Trung tâm sẽ duyệt tài khoản trước khi bạn xem được thông tin.',
    'auth.trust': 'Thông tin của học viên chỉ hiển thị với phụ huynh và giáo viên của lớp đó.',
    'auth.zalo': 'Cần giúp đỡ? Nhắn Zalo cho trung tâm', 'pw.show': 'Hiện mật khẩu', 'pw.hide': 'Ẩn mật khẩu',
    phone: 'Số điện thoại', password: 'Mật khẩu', fullName: 'Họ và tên',
    'pw.hint': 'Ít nhất 8 ký tự', 'name.hint': 'Tên phụ huynh hoặc giáo viên',
    'login.btn': 'Đăng nhập', 'signup.btn': 'Tạo tài khoản',
    'login.bad': 'Sai số điện thoại hoặc mật khẩu.',
    'login.forgot': 'Quên mật khẩu? Nhắn Zalo cho trung tâm theo số 0975 795 446 để được đặt lại.',
    'consent': 'Tôi đồng ý để Pollan Academy lưu họ tên, số điện thoại của tôi và thông tin điểm danh của con tôi, chỉ để quản lý việc học tại trung tâm. Tôi có thể yêu cầu xoá bất cứ lúc nào.',
    'err.phone': 'Nhập số điện thoại 10 số, ví dụ 0912 345 678.',
    'err.password': 'Mật khẩu cần ít nhất 8 ký tự.',
    'err.name': 'Nhập họ và tên.',
    'err.consent': 'Vui lòng đánh dấu đồng ý để tạo tài khoản.',
    'err.exists': 'Số điện thoại này đã có tài khoản. Hãy đăng nhập.',
    'err.network': 'Không kết nối được. Kiểm tra mạng và thử lại.',
    'err.generic': 'Đã có lỗi. Thử lại hoặc nhắn Zalo cho trung tâm.',
    working: 'Đang xử lý…',
    'signup.done': 'Đã gửi đăng ký! Trung tâm sẽ kiểm tra và duyệt tài khoản của bạn. Sau khi được duyệt, bạn đăng nhập tại đây.',
    'wait.login': 'Tài khoản của bạn đang chờ trung tâm duyệt. Bạn sẽ đăng nhập được sau khi được duyệt. Cần nhanh hơn? Nhắn Zalo 0975 795 446.',
    'pending.rejected': 'Tài khoản này chưa được kích hoạt. Vui lòng liên hệ trung tâm qua Zalo 0975 795 446.',
    hello: 'Xin chào, {name}',
    'parent.lead': 'Thông tin lớp học và điểm danh của con.',
    'parent.none': 'Trung tâm chưa liên kết tài khoản của bạn với học viên nào. Vui lòng nhắn Zalo cho trung tâm.',
    'parent.month': 'Tháng này', 'parent.history': 'Các buổi gần đây', 'parent.noLessons': 'Chưa có buổi học nào được điểm danh.',
    teacherLabel: 'Giáo viên', schedule: 'Lịch học', noClass: 'Chưa xếp lớp',
    present: 'Có mặt', late: 'Đi muộn', absent: 'Vắng',
    'teacher.lead': 'Chọn lớp và ngày, đánh dấu từng học viên rồi bấm Lưu.',
    'teacher.none': 'Bạn chưa được xếp lớp nào. Vui lòng liên hệ trung tâm.',
    'att.class': 'Lớp', 'att.date': 'Ngày học', 'att.allPresent': 'Còn lại: có mặt', 'att.save': 'Lưu điểm danh',
    'att.today': 'Hôm nay', 'att.prev': 'Ngày trước', 'att.next': 'Ngày sau', 'att.unmarked': 'Chưa đánh dấu',
    'att.progress': 'Đã đánh dấu {n}/{total}', 'att.discard': 'Bạn chưa lưu điểm danh. Bỏ các thay đổi?',
    'att.saved': 'Đã lưu điểm danh cho {n} học viên.', 'att.pick': 'Chưa đánh dấu học viên nào.',
    'att.noStudents': 'Lớp này chưa có học viên.', 'att.recent': 'Các buổi đã điểm danh', 'att.unsaved': 'Chưa lưu',
    'admin.title': 'Quản lý trung tâm',
    'tab.pending': 'Chờ duyệt', 'tab.classes': 'Lớp học', 'tab.students': 'Học viên', 'tab.accounts': 'Tài khoản', 'tab.attendance': 'Điểm danh',
    'pending.none': 'Không có tài khoản nào đang chờ duyệt.',
    'approve.parent': 'Duyệt: phụ huynh', 'approve.teacher': 'Duyệt: giáo viên', reject: 'Từ chối',
    signedUp: 'Đăng ký {date}',
    'class.add': 'Thêm lớp', 'class.name': 'Tên lớp', 'class.schedule': 'Lịch học (không bắt buộc)',
    'class.namePh': 'Kids Movers A2', 'class.schedulePh': 'Thứ Ba và Thứ Năm, 17:30 – 18:45',
    'class.none': 'Chưa có lớp nào. Thêm lớp đầu tiên ở trên.',
    'class.teachers': 'Giáo viên', 'class.students': 'Học viên', 'class.delete': 'Xoá lớp',
    'class.edit': 'Đổi tên / lịch học', 'class.newName': 'Tên lớp mới:', 'class.newSchedule': 'Lịch học (để trống nếu không cần):',
    'student.edit': 'Sửa tên', 'student.newName': 'Họ tên mới của học viên:',
    'class.deleteQ': 'Xoá lớp "{name}"? Toàn bộ điểm danh của lớp này cũng sẽ bị xoá.',
    addTeacher: 'Thêm giáo viên…', addStudent: 'Thêm học viên…', addParent: 'Thêm phụ huynh…', add: 'Thêm',
    remove: 'Bỏ {name}', none: 'Chưa có',
    'student.add': 'Thêm học viên', 'student.name': 'Họ tên học viên', 'student.class': 'Lớp (không bắt buộc)',
    'student.none': 'Chưa có học viên nào.', 'student.parents': 'Phụ huynh', 'student.classes': 'Lớp',
    'student.delete': 'Xoá học viên', 'student.deleteQ': 'Xoá học viên "{name}"? Toàn bộ điểm danh của học viên này cũng sẽ bị xoá.',
    'role.parent': 'Phụ huynh', 'role.teacher': 'Giáo viên', 'role.admin': 'Quản trị', 'role.rejected': 'Đã từ chối', 'role.pending': 'Chờ duyệt',
    'acc.reset': 'Đặt lại mật khẩu', 'acc.delete': 'Xoá tài khoản', 'acc.you': '(bạn)',
    'acc.resetQ': 'Mật khẩu mới cho {name} (ít nhất 8 ký tự):', 'acc.resetDone': 'Đã đặt lại mật khẩu cho {name}. Hãy báo mật khẩu mới cho họ.',
    'acc.deleteQ': 'Xoá vĩnh viễn tài khoản của {name}? Không thể hoàn tác.',
    'acc.makeParent': 'Đổi thành phụ huynh', 'acc.makeTeacher': 'Đổi thành giáo viên',
    'acc.none': 'Chưa có tài khoản nào được duyệt.',
    choose: 'Chọn…',
  },
  en: {
    'portal.sub': 'Portal', logout: 'Log out', loading: 'Loading…',
    backHome: '← Back to Pollan Academy home', help: 'Need help? Call or message on Zalo',
    'auth.title': 'Parent and teacher portal',
    'auth.lead': 'Parents see their child’s attendance. Teachers take attendance for their classes.',
    'auth.login': 'Log in', 'auth.signup': 'Create account',
    'auth.eyebrow': 'Parent and teacher portal',
    'auth.heroTitle': 'Follow your child’s learning, lesson by lesson.',
    'auth.p1': 'See if your child was present, late or absent at every lesson',
    'auth.p2': 'Teachers take attendance in seconds on their phone',
    'auth.p3': 'Only people approved by the centre can see it',
    'auth.welcome': 'Welcome back', 'auth.welcomeSub': 'Log in with the phone number you signed up with.',
    'auth.newTitle': 'Create your account', 'auth.newSub': 'For Pollan parents and teachers. The centre approves each account before you can see any information.',
    'auth.trust': 'Student information is only shown to that class’s parents and teachers.',
    'auth.zalo': 'Need help? Message the centre on Zalo', 'pw.show': 'Show password', 'pw.hide': 'Hide password',
    phone: 'Phone number', password: 'Password', fullName: 'Full name',
    'pw.hint': 'At least 8 characters', 'name.hint': 'Parent’s or teacher’s name',
    'login.btn': 'Log in', 'signup.btn': 'Create account',
    'login.bad': 'Wrong phone number or password.',
    'login.forgot': 'Forgot your password? Message the centre on Zalo at 0975 795 446 to reset it.',
    'consent': 'I agree that Pollan Academy may store my name, my phone number and my child’s attendance, only to manage lessons at the centre. I can ask for it to be deleted at any time.',
    'err.phone': 'Enter a 10-digit phone number, for example 0912 345 678.',
    'err.password': 'The password needs at least 8 characters.',
    'err.name': 'Enter your full name.',
    'err.consent': 'Tick the box to agree before creating an account.',
    'err.exists': 'This phone number already has an account. Log in instead.',
    'err.network': 'Couldn’t connect. Check your internet and try again.',
    'err.generic': 'Something went wrong. Try again or message the centre on Zalo.',
    working: 'Working…',
    'signup.done': 'Sign-up sent! The centre will check and approve your account. Once it’s approved, log in here.',
    'wait.login': 'Your account is waiting for the centre to approve it. You can log in once it’s approved. In a hurry? Message 0975 795 446 on Zalo.',
    'pending.rejected': 'This account isn’t active. Please contact the centre on Zalo at 0975 795 446.',
    hello: 'Hello, {name}',
    'parent.lead': 'Your child’s class and attendance.',
    'parent.none': 'The centre hasn’t linked your account to a student yet. Please message the centre on Zalo.',
    'parent.month': 'This month', 'parent.history': 'Recent lessons', 'parent.noLessons': 'No lessons have been marked yet.',
    teacherLabel: 'Teacher', schedule: 'Schedule', noClass: 'Not in a class yet',
    present: 'Present', late: 'Late', absent: 'Absent',
    'teacher.lead': 'Choose a class and date, mark each student, then tap Save.',
    'teacher.none': 'You haven’t been added to a class yet. Please contact the centre.',
    'att.class': 'Class', 'att.date': 'Lesson date', 'att.allPresent': 'Rest: present', 'att.save': 'Save attendance',
    'att.today': 'Today', 'att.prev': 'Previous day', 'att.next': 'Next day', 'att.unmarked': 'Not marked',
    'att.progress': 'Marked {n} of {total}', 'att.discard': 'You haven’t saved this attendance. Discard your changes?',
    'att.saved': 'Attendance saved for {n} students.', 'att.pick': 'No students marked yet.',
    'att.noStudents': 'This class has no students yet.', 'att.recent': 'Lessons already marked', 'att.unsaved': 'Not saved',
    'admin.title': 'Manage the centre',
    'tab.pending': 'Waiting', 'tab.classes': 'Classes', 'tab.students': 'Students', 'tab.accounts': 'Accounts', 'tab.attendance': 'Attendance',
    'pending.none': 'No accounts are waiting for approval.',
    'approve.parent': 'Approve as parent', 'approve.teacher': 'Approve as teacher', reject: 'Reject',
    signedUp: 'Signed up {date}',
    'class.add': 'Add class', 'class.name': 'Class name', 'class.schedule': 'Schedule (optional)',
    'class.namePh': 'Kids Movers A2', 'class.schedulePh': 'Tue and Thu, 17:30 – 18:45',
    'class.none': 'No classes yet. Add the first one above.',
    'class.teachers': 'Teachers', 'class.students': 'Students', 'class.delete': 'Delete class',
    'class.edit': 'Rename / schedule', 'class.newName': 'New class name:', 'class.newSchedule': 'Schedule (leave empty if not needed):',
    'student.edit': 'Edit name', 'student.newName': 'New name for the student:',
    'class.deleteQ': 'Delete the class "{name}"? All its attendance will be deleted too.',
    addTeacher: 'Add teacher…', addStudent: 'Add student…', addParent: 'Add parent…', add: 'Add',
    remove: 'Remove {name}', none: 'None yet',
    'student.add': 'Add student', 'student.name': 'Student’s full name', 'student.class': 'Class (optional)',
    'student.none': 'No students yet.', 'student.parents': 'Parents', 'student.classes': 'Classes',
    'student.delete': 'Delete student', 'student.deleteQ': 'Delete the student "{name}"? All their attendance will be deleted too.',
    'role.parent': 'Parent', 'role.teacher': 'Teacher', 'role.admin': 'Admin', 'role.rejected': 'Rejected', 'role.pending': 'Waiting',
    'acc.reset': 'Reset password', 'acc.delete': 'Delete account', 'acc.you': '(you)',
    'acc.resetQ': 'New password for {name} (at least 8 characters):', 'acc.resetDone': 'Password reset for {name}. Tell them the new password.',
    'acc.deleteQ': 'Permanently delete {name}’s account? This can’t be undone.',
    'acc.makeParent': 'Change to parent', 'acc.makeTeacher': 'Change to teacher',
    'acc.none': 'No approved accounts yet.',
    choose: 'Choose…',
  },
};

let lang = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'vi') return q;
  try { const s = localStorage.getItem('pollan-lang'); if (s === 'en' || s === 'vi') return s; } catch (e) {}
  return 'vi';
})();

function t(key, vars) {
  let s = (TEXT[lang] && TEXT[lang][key]) || TEXT.vi[key] || key;
  if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
  return s;
}

/* ------------------------------------------------------------------
   Small DOM helper. User data always goes in as text, never as HTML.
   ------------------------------------------------------------------ */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'text') el.textContent = v;
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, v);
    }
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

function render(...nodes) {
  app.replaceChildren(...nodes);
}

/* Icons (Lucide-style outlines), drawn from fixed shapes, never from data */
const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  phone: [['path', { d: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z' }]],
  lock: [['rect', { x: 3, y: 11, width: 18, height: 11, rx: 2 }], ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }]],
  user: [['path', { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' }], ['circle', { cx: 12, cy: 7, r: 4 }]],
  users: [['path', { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' }], ['circle', { cx: 9, cy: 7, r: 4 }], ['path', { d: 'M22 21v-2a4 4 0 0 0-3-3.87' }], ['path', { d: 'M16 3.13a4 4 0 0 1 0 7.75' }]],
  eye: [['path', { d: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
  'eye-off': [['path', { d: 'M9.88 9.88a3 3 0 1 0 4.24 4.24' }], ['path', { d: 'M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68' }], ['path', { d: 'M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61' }], ['path', { d: 'M2 2l20 20' }]],
  calendar: [['rect', { x: 3, y: 4, width: 18, height: 18, rx: 2 }], ['path', { d: 'M16 2v4M8 2v4M3 10h18' }], ['path', { d: 'm9 16 2 2 4-4' }]],
  shield: [['path', { d: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10' }], ['path', { d: 'm9 12 2 2 4-4' }]],
  message: [['path', { d: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z' }]],
  chevron: [['path', { d: 'm9 18 6-6-6-6' }]],
  'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
  alert: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 8v4M12 16h.01' }]],
  clock: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 6v6l4 2' }]],
  check: [['path', { d: 'M20 6 9 17l-5-5' }]],
  x: [['path', { d: 'M18 6 6 18M6 6l12 12' }]],
};
function icon(name, cls) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'ico' + (cls ? ' ' + cls : ''));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  (ICONS[name] || []).forEach(([tag, attrs]) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    svg.append(el);
  });
  return svg;
}

function field(id, labelKey, input, hintKey, iconName, trailing) {
  input.id = id;
  const err = h('p', { class: 'err', id: id + '-err' });
  input.setAttribute('aria-describedby', (hintKey ? id + '-hint ' : '') + id + '-err');
  const control = iconName || trailing
    ? h('div', { class: 'input-wrap' + (iconName ? ' has-icon' : '') + (trailing ? ' has-trail' : '') },
        iconName ? icon(iconName, 'input-icon') : null, input, trailing)
    : input;
  return h('div', { class: 'field' },
    h('label', { for: id, text: t(labelKey) }),
    hintKey ? h('p', { class: 'hint', id: id + '-hint', text: t(hintKey) }) : null,
    control, err);
}

function pwToggle(input) {
  const btn = h('button', { type: 'button', class: 'pw-toggle', 'aria-pressed': 'false', 'aria-label': t('pw.show') }, icon('eye'));
  btn.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', t(show ? 'pw.hide' : 'pw.show'));
    btn.replaceChildren(icon(show ? 'eye-off' : 'eye'));
  });
  return btn;
}

function setAlert(el, msg) {
  el.replaceChildren();
  el.hidden = !msg;
  if (msg) el.append(icon('alert'), h('span', { text: msg }));
}

function pageHead(title, sub) {
  const words = (me.full_name || '?').trim().split(/\s+/);
  const initial = (words[words.length - 1] || '?').charAt(0).toUpperCase();
  return h('header', { class: 'page-head' },
    h('span', { class: 'avatar', 'aria-hidden': 'true', text: initial }),
    h('div', null,
      h('p', { class: 'role-chip', text: t('role.' + me.role) }),
      h('h1', { text: title }),
      sub ? h('p', { class: 'lead', text: sub }) : null));
}

function setErr(input, key) {
  const err = document.getElementById(input.id + '-err');
  if (err) err.textContent = key ? t(key) : '';
  if (key) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
  return !key;
}

function normalisePhone(v) {
  let d = String(v).replace(/[\s.\-()]/g, '');
  if (d.startsWith('+84')) d = '0' + d.slice(3);
  else if (d.startsWith('84') && d.length === 11) d = '0' + d.slice(2);
  return d;
}
const phoneOk = (p) => /^0\d{9}$/.test(p);
const fmtPhone = (p) => (p && p.length === 10 ? p.slice(0, 4) + ' ' + p.slice(4, 7) + ' ' + p.slice(7) : p || '');

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function fmtDate(iso, withWeekday = true) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN',
    withWeekday ? { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' } : { day: '2-digit', month: '2-digit', year: 'numeric' }
  ).format(date);
}
const byName = (a, b) => (a.full_name || a.name || '').localeCompare(b.full_name || b.name || '', 'vi');
const badge = (status) => h('span', { class: 'badge badge-' + status, text: t(status) });

function busy(btn, on) {
  if (!btn) return;
  if (on) { btn.dataset.label = btn.textContent; btn.textContent = t('working'); btn.disabled = true; btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true'); }
  else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; btn.classList.remove('is-busy'); btn.removeAttribute('aria-busy'); }
}

async function check(promise) {
  const { data, error } = await promise;
  if (error) { console.error(error); throw error; }
  return data;
}

/* ------------------------------------------------------------------
   Language switch
   ------------------------------------------------------------------ */
function applyStaticText() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  document.querySelectorAll('.lang-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.title = 'Pollan Academy | ' + t('auth.title');
}
document.querySelectorAll('.lang-switch button').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.lang === lang) return;
  lang = b.dataset.lang;
  try { localStorage.setItem('pollan-lang', lang); } catch (e) {}
  applyStaticText();
  rerender();
}));

/* ------------------------------------------------------------------
   Session and routing
   ------------------------------------------------------------------ */
let me = null;          // { id, full_name, role }
let rerender = () => {};

async function start() {
  applyStaticText();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return showAuth();
  await routeForUser(session.user.id);
}

async function routeForUser(userId, phone) {
  try {
    me = await check(sb.from('profiles').select('id, full_name, role').eq('id', userId).single());
  } catch (e) {
    await sb.auth.signOut();
    return showAuth();
  }
  if (!['admin', 'teacher', 'parent'].includes(me.role)) {
    // Not approved (yet): never stay logged in. Explain and show the login page.
    const notice = me.role === 'rejected'
      ? { kind: 'bad', key: 'pending.rejected', phone }
      : { kind: 'wait', key: 'wait.login', phone };
    me = null;
    await sb.auth.signOut();
    return showAuth('login', notice);
  }
  logoutBtn.hidden = false;
  document.body.classList.remove('is-auth');
  if (me.role === 'admin') return showAdmin();
  if (me.role === 'teacher') return showTeacher();
  return showParent();
}

logoutBtn.addEventListener('click', async () => {
  await sb.auth.signOut();
  me = null;
  logoutBtn.hidden = true;
  showAuth();
});

/* ------------------------------------------------------------------
   Log in / create account
   ------------------------------------------------------------------ */
// notice: optional { kind: 'ok' | 'wait' | 'bad', key, phone } shown above the form
function showAuth(tab = 'login', notice = null) {
  rerender = () => showAuth(tab, notice);
  logoutBtn.hidden = true;
  document.body.classList.add('is-auth');
  const isLogin = tab === 'login';
  const noticeEl = notice
    ? h('div', { class: 'notice notice-' + notice.kind, role: 'status' },
        icon(notice.kind === 'ok' ? 'check' : notice.kind === 'wait' ? 'clock' : 'alert'),
        h('span', { text: t(notice.key) }))
    : null;

  const switchTo = (next) => { if (next === tab) return; showAuth(next); document.getElementById('tab-' + next).focus(); };
  const tabBtn = (id, key) => h('button', {
    type: 'button', role: 'tab', id: 'tab-' + id, 'aria-controls': 'auth-form',
    'aria-selected': String(tab === id), tabindex: tab === id ? '0' : '-1',
    onclick: () => switchTo(id), text: t(key),
  });
  const tabs = h('div', { class: 'segmented', role: 'tablist', 'aria-label': t('auth.eyebrow') },
    tabBtn('login', 'auth.login'), tabBtn('signup', 'auth.signup'));
  tabs.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      switchTo(isLogin ? 'signup' : 'login');
    }
  });

  const hero = h('aside', { class: 'auth-hero' },
    h('img', {
      class: 'auth-photo', src: 'img/teacher-1000.webp', srcset: 'img/teacher-600.webp 600w, img/teacher-1000.webp 1000w',
      sizes: '(max-width: 899px) 100vw, 50vw', width: '1000', height: '750', alt: '', decoding: 'async', fetchpriority: 'high',
    }),
    h('div', { class: 'auth-hero-inner' },
      h('p', { class: 'eyebrow' }, icon('shield'), t('auth.eyebrow')),
      h('h1', { class: 'auth-title', text: t('auth.heroTitle') }),
      h('ul', { class: 'auth-points' }, [['calendar', 'auth.p1'], ['users', 'auth.p2'], ['lock', 'auth.p3']].map(([i, k]) =>
        h('li', null, h('span', { class: 'pt-ico' }, icon(i)), h('span', { text: t(k) }))))));

  const panel = h('section', { class: 'auth-panel', 'aria-labelledby': 'auth-heading' },
    h('div', { class: 'auth-card' },
      h('h2', { id: 'auth-heading', text: t(isLogin ? 'auth.welcome' : 'auth.newTitle') }),
      h('p', { class: 'auth-sub', text: t(isLogin ? 'auth.welcomeSub' : 'auth.newSub') }),
      tabs,
      noticeEl,
      h('div', { id: 'auth-form', role: 'tabpanel', 'aria-labelledby': 'tab-' + tab }, isLogin ? loginForm(notice && notice.phone) : signupForm()),
      h('p', { class: 'trust' }, icon('shield'), h('span', { text: t('auth.trust') }))),
    h('a', { class: 'help-card', href: 'https://zalo.me/0975795446', target: '_blank', rel: 'noopener' },
      h('span', { class: 'help-ico' }, icon('message')),
      h('span', null, h('strong', { text: t('auth.zalo') }), h('small', { text: '0975 795 446' })),
      icon('chevron', 'arrow')));

  render(h('div', { class: 'auth' }, hero, panel));
}

function loginForm(prefillPhone) {
  const phone = h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '0912 345 678', required: true, value: prefillPhone ? fmtPhone(prefillPhone) : null });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', required: true });
  const status = h('div', { class: 'alert', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn btn-primary btn-block', text: t('login.btn') });
  const form = h('form', { novalidate: true },
    field('l-phone', 'phone', phone, null, 'phone'),
    field('l-pw', 'password', pw, null, 'lock', pwToggle(pw)),
    btn, status,
    h('p', { class: 'forgot', text: t('login.forgot') }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(status, '');
    const p = normalisePhone(phone.value);
    const ok = [setErr(phone, phoneOk(p) ? null : 'err.phone'), setErr(pw, pw.value ? null : 'err.password')].every(Boolean);
    if (!ok) { (phoneOk(p) ? pw : phone).focus(); return; }
    busy(btn, true);
    const { data, error } = await sb.auth.signInWithPassword({ email: p + '@' + EMAIL_DOMAIN, password: pw.value });
    busy(btn, false);
    if (error) { setAlert(status, /fetch|network/i.test(error.message) ? t('err.network') : t('login.bad')); return; }
    await routeForUser(data.user.id, p);
    app.focus();
  });
  return form;
}

function signupForm() {
  const name = h('input', { type: 'text', autocomplete: 'name', required: true, maxlength: '80' });
  const phone = h('input', { type: 'tel', inputmode: 'tel', autocomplete: 'tel', placeholder: '0912 345 678', required: true });
  const pw = h('input', { type: 'password', autocomplete: 'new-password', required: true, minlength: '8' });
  const consent = h('input', { type: 'checkbox', id: 's-consent' });
  const consentErr = h('p', { class: 'err', id: 's-consent-err' });
  const status = h('div', { class: 'alert', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'btn btn-primary btn-block', text: t('signup.btn') });
  const form = h('form', { novalidate: true },
    field('s-name', 'fullName', name, 'name.hint', 'user'),
    field('s-phone', 'phone', phone, null, 'phone'),
    field('s-pw', 'password', pw, 'pw.hint', 'lock', pwToggle(pw)),
    h('div', { class: 'field' }, h('label', { class: 'check', for: 's-consent' }, consent, h('span', { text: t('consent') })), consentErr),
    btn, status);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAlert(status, '');
    const p = normalisePhone(phone.value);
    const n = name.value.trim();
    const ok = [
      setErr(name, n.length >= 2 ? null : 'err.name'),
      setErr(phone, phoneOk(p) ? null : 'err.phone'),
      setErr(pw, pw.value.length >= 8 ? null : 'err.password'),
      setErr(consent, consent.checked ? null : 'err.consent'),
    ].every(Boolean);
    if (!ok) { const first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
    busy(btn, true);
    let res;
    try {
      res = await fetch(SUPABASE_URL + '/functions/v1/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
        body: JSON.stringify({ phone: p, full_name: n, password: pw.value, consent: true }),
      });
    } catch (err) {
      busy(btn, false); setAlert(status, t('err.network')); return;
    }
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      busy(btn, false);
      setAlert(status, body.error === 'exists' ? t('err.exists') : body.error === 'phone' ? t('err.phone') : t('err.generic'));
      return;
    }
    // Not logged in until the centre approves the account.
    busy(btn, false);
    showAuth('login', { kind: 'ok', key: 'signup.done', phone: p });
    app.focus();
  });
  return form;
}

/* ------------------------------------------------------------------
   Parent view
   ------------------------------------------------------------------ */
async function showParent() {
  rerender = showParent;
  render(h('p', { class: 'note', text: t('loading') }));
  let links;
  try {
    links = await check(sb.from('student_parents')
      .select('students(id, full_name, class_students(classes(id, name, schedule, class_teachers(profiles(full_name)))), attendance(lesson_date, status, class_id))')
      .eq('parent_id', me.id));
  } catch (e) { return render(h('p', { class: 'note bad', text: t('err.generic') })); }

  const kids = links.map((l) => l.students).filter(Boolean).sort(byName);
  const head = [pageHead(t('hello', { name: me.full_name }), t('parent.lead'))];
  if (!kids.length) return render(...head, h('div', { class: 'card' }, h('p', { text: t('parent.none') })));

  const month = todayISO().slice(0, 7);
  const cards = kids.map((kid) => {
    const classes = (kid.class_students || []).map((cs) => cs.classes).filter(Boolean);
    const classNames = Object.fromEntries(classes.map((c) => [c.id, c.name]));
    const att = (kid.attendance || []).slice().sort((a, b) => b.lesson_date.localeCompare(a.lesson_date));
    const thisMonth = att.filter((a) => a.lesson_date.startsWith(month));
    const n = (s) => thisMonth.filter((a) => a.status === s).length;
    return h('section', { class: 'card' },
      h('h2', { text: kid.full_name }),
      classes.length ? classes.map((c) => h('div', { class: 'stack', style: 'margin-bottom:1rem' },
        h('h3', { text: c.name }),
        c.schedule ? h('p', null, h('span', { class: 'label', text: t('schedule') + ': ' }), c.schedule) : null,
        h('p', null, h('span', { class: 'label', text: t('teacherLabel') + ': ' }),
          (c.class_teachers || []).map((ct) => ct.profiles && ct.profiles.full_name).filter(Boolean).join(', ') || t('none'))))
        : h('p', { class: 'note', text: t('noClass') }),
      h('h3', { text: t('parent.month') }),
      h('div', { class: 'stats' },
        h('div', { class: 'stat stat-present' }, icon('check'), h('b', { text: n('present') }), h('span', { text: t('present') })),
        h('div', { class: 'stat stat-late' }, icon('clock'), h('b', { text: n('late') }), h('span', { text: t('late') })),
        h('div', { class: 'stat stat-absent' }, icon('x'), h('b', { text: n('absent') }), h('span', { text: t('absent') }))),
      h('h3', { text: t('parent.history') }),
      att.length
        ? h('ul', { class: 'history' }, att.slice(0, 30).map((a) => h('li', null,
            h('span', null, fmtDate(a.lesson_date), classes.length > 1 ? h('span', { class: 'note', text: ' · ' + (classNames[a.class_id] || '') }) : null),
            badge(a.status))))
        : h('p', { class: 'note', text: t('parent.noLessons') }));
  });
  render(...head, ...cards);
}

/* ------------------------------------------------------------------
   Taking attendance (teachers, and the admin for any class)
   ------------------------------------------------------------------ */
const STATUSES = ['present', 'late', 'absent'];
const STATUS_ICON = { present: 'check', late: 'clock', absent: 'x' };
const isoOf = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function shiftISO(iso, days) { const [y, m, d] = iso.split('-').map(Number); return isoOf(new Date(y, m - 1, d + days)); }
function fmtLong(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(y, m - 1, d));
}
function initialOf(name) { const w = String(name || '?').trim().split(/\s+/); return (w[w.length - 1] || '?').charAt(0).toUpperCase(); }

function attendanceTaker(classes, state = {}) {
  if (!classes.length) return h('div', { class: 'card' }, h('p', { text: t('teacher.none') }));
  const sorted = classes.slice().sort(byName);
  if (!state.classId || !sorted.some((c) => c.id === state.classId)) state.classId = sorted[0].id;
  if (!state.date) state.date = todayISO();

  let students = [];
  let dirty = false;

  const classPicker = h('div', { class: 'class-pills', role: 'radiogroup', 'aria-label': t('att.class') });
  const dayLabel = h('h3', { class: 'day-label' });
  const todayBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('att.today') });
  const date = h('input', { type: 'date', class: 'date-input', 'aria-label': t('att.date') });
  const prevBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('att.prev') }, icon('chevron-left'));
  const nextBtn = h('button', { type: 'button', class: 'icon-btn', 'aria-label': t('att.next') }, icon('chevron'));
  const summary = h('div', { class: 'att-summary', 'aria-live': 'polite' });
  const allBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('att.allPresent') });
  const list = h('div', { class: 'att-list' });
  const progress = h('strong', { class: 'att-progress' });
  const status = h('span', { class: 'att-status', role: 'status' });
  const saveBtn = h('button', { type: 'button', class: 'btn btn-light', text: t('att.save') });
  const bar = h('div', { class: 'att-bar' }, h('div', { class: 'att-bar-text' }, progress, status), saveBtn);
  const recent = h('ul', { class: 'recent-list' });

  const okToLeave = () => !dirty || confirm(t('att.discard'));
  function go(classId, iso) {
    if ((classId === state.classId && iso === state.date) || !okToLeave()) { date.value = state.date; return; }
    state.classId = classId; state.date = iso;
    load();
  }

  function drawHeader() {
    classPicker.replaceChildren(...sorted.map((c) => h('button', {
      type: 'button', role: 'radio', class: 'pill', 'aria-checked': String(c.id === state.classId),
      onclick: () => go(c.id, state.date),
    }, c.name)));
    dayLabel.textContent = fmtLong(state.date);
    date.value = state.date;
    todayBtn.hidden = state.date === todayISO();
  }

  function picked(s) { const r = list.querySelector(`input[name="st-${s.id}"]:checked`); return r ? r.value : null; }

  function refreshCounts() {
    const n = { present: 0, late: 0, absent: 0 };
    let marked = 0;
    students.forEach((s) => { const v = picked(s); if (v) { n[v]++; marked++; } });
    list.querySelectorAll('.att-row').forEach((row) => { row.dataset.status = picked({ id: row.dataset.id }) || ''; });
    summary.replaceChildren(
      ...STATUSES.map((st) => h('span', { class: 'sum sum-' + st }, icon(STATUS_ICON[st]), `${t(st)} ${n[st]}`)),
      h('span', { class: 'sum sum-unmarked' }, `${t('att.unmarked')} ${students.length - marked}`));
    progress.textContent = t('att.progress', { n: marked, total: students.length });
    bar.hidden = !students.length;
  }

  function setStatus(key, kind, vars) { status.textContent = key ? t(key, vars) : ''; status.dataset.kind = kind || ''; }

  function onMark() { dirty = true; setStatus('att.unsaved', 'wait'); refreshCounts(); }

  async function load() {
    dirty = false;
    drawHeader();
    setStatus('');
    list.replaceChildren(h('p', { class: 'note', text: t('loading') }));
    try {
      const [cs, marks, hist] = await Promise.all([
        check(sb.from('class_students').select('student_id, students(id, full_name, active)').eq('class_id', state.classId)),
        check(sb.from('attendance').select('student_id, status').eq('class_id', state.classId).eq('lesson_date', state.date)),
        check(sb.from('attendance').select('lesson_date, status').eq('class_id', state.classId).order('lesson_date', { ascending: false }).limit(1000)),
      ]);
      students = cs.map((r) => r.students).filter((s) => s && s.active).sort(byName);
      const mark = Object.fromEntries(marks.map((m) => [m.student_id, m.status]));
      if (!students.length) list.replaceChildren(h('p', { class: 'note', text: t('att.noStudents') }));
      else list.replaceChildren(...students.map((s) => h('div', { class: 'att-row', 'data-id': s.id },
        h('span', { class: 'mini-avatar', 'aria-hidden': 'true', text: initialOf(s.full_name) }),
        h('span', { class: 'name', id: 'n-' + s.id, text: s.full_name }),
        h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': 'n-' + s.id },
          STATUSES.map((st) => h('label', { class: 'seg-' + st, title: t(st) },
            h('input', { type: 'radio', name: 'st-' + s.id, value: st, checked: mark[s.id] === st, onchange: onMark }),
            icon(STATUS_ICON[st]),
            h('span', { class: 'visually-hidden', text: t(st) })))))));
      refreshCounts();

      const byDate = {};
      hist.forEach((r) => { (byDate[r.lesson_date] = byDate[r.lesson_date] || { present: 0, late: 0, absent: 0 })[r.status]++; });
      const dates = Object.keys(byDate).slice(0, 10);
      recent.replaceChildren(...(dates.length ? dates.map((d) => h('li', null,
        h('button', { type: 'button', class: 'recent-item', 'aria-current': d === state.date ? 'date' : null, onclick: () => go(state.classId, d) },
          h('span', { class: 'recent-date', text: fmtDate(d) }),
          h('span', { class: 'recent-counts' }, STATUSES.map((st) => h('span', { class: 'mini mini-' + st, title: t(st) }, icon(STATUS_ICON[st]), String(byDate[d][st]))))))) :
        [h('li', { class: 'note', text: t('parent.noLessons') })]));
    } catch (e) {
      list.replaceChildren(h('p', { class: 'note bad', text: t('err.generic') }));
    }
  }

  allBtn.addEventListener('click', () => {
    let changed = false;
    students.forEach((s) => {
      if (!picked(s)) { const r = list.querySelector(`input[name="st-${s.id}"][value="present"]`); if (r) { r.checked = true; changed = true; } }
    });
    if (changed) onMark();
  });

  saveBtn.addEventListener('click', async () => {
    const rows = students.map((s) => { const v = picked(s); return v ? { class_id: state.classId, student_id: s.id, lesson_date: state.date, status: v } : null; }).filter(Boolean);
    if (!rows.length) { setStatus('att.pick', 'bad'); return; }
    busy(saveBtn, true);
    try {
      await check(sb.from('attendance').upsert(rows, { onConflict: 'class_id,student_id,lesson_date' }));
      busy(saveBtn, false);
      await load();
      setStatus('att.saved', 'ok', { n: rows.length });
    } catch (e) {
      busy(saveBtn, false);
      setStatus('err.generic', 'bad');
    }
  });

  date.addEventListener('change', () => { if (date.value) go(state.classId, date.value); });
  prevBtn.addEventListener('click', () => go(state.classId, shiftISO(state.date, -1)));
  nextBtn.addEventListener('click', () => go(state.classId, shiftISO(state.date, 1)));
  todayBtn.addEventListener('click', () => go(state.classId, todayISO()));
  load();

  return h('section', { class: 'card att-card' },
    h('p', { class: 'label', text: t('att.class') }),
    classPicker,
    h('div', { class: 'att-day' }, dayLabel, todayBtn),
    h('div', { class: 'date-row' }, prevBtn, date, nextBtn),
    summary,
    h('div', { class: 'att-tools' }, allBtn),
    list,
    bar,
    h('h3', { class: 'recent-title', text: t('att.recent') }),
    recent);
}

async function showTeacher() {
  const state = {};
  rerender = () => drawTeacher(state);
  drawTeacher(state);
}
async function drawTeacher(state) {
  render(h('p', { class: 'note', text: t('loading') }));
  let classes;
  try {
    classes = (await check(sb.from('class_teachers').select('classes(id, name, schedule, active)').eq('teacher_id', me.id)))
      .map((r) => r.classes).filter((c) => c && c.active);
  } catch (e) { return render(h('p', { class: 'note bad', text: t('err.generic') })); }
  render(pageHead(t('hello', { name: me.full_name }), t('teacher.lead')), attendanceTaker(classes, state));
}

/* ------------------------------------------------------------------
   Admin
   ------------------------------------------------------------------ */
const adminState = { tab: null, attendance: {} };
let db = null;

async function loadAdminData() {
  const [profiles, classes, classTeachers, students, classStudents, studentParents] = await Promise.all([
    check(sb.from('profiles').select('id, full_name, role, created_at, profile_phones(phone)')),
    check(sb.from('classes').select('id, name, schedule, active, created_at')),
    check(sb.from('class_teachers').select('class_id, teacher_id')),
    check(sb.from('students').select('id, full_name, active')),
    check(sb.from('class_students').select('class_id, student_id')),
    check(sb.from('student_parents').select('student_id, parent_id')),
  ]);
  profiles.forEach((p) => {
    const ph = Array.isArray(p.profile_phones) ? p.profile_phones[0] : p.profile_phones;
    p.phone = ph ? ph.phone : '';
  });
  db = { profiles, classes, classTeachers, students, classStudents, studentParents };
  db.byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
  db.student = Object.fromEntries(students.map((s) => [s.id, s]));
  db.class = Object.fromEntries(classes.map((c) => [c.id, c]));
}

async function showAdmin() {
  rerender = drawAdmin;
  render(h('p', { class: 'note', text: t('loading') }));
  try { await loadAdminData(); } catch (e) { return render(h('p', { class: 'note bad', text: t('err.generic') })); }
  if (!adminState.tab) adminState.tab = db.profiles.some((p) => p.role === 'pending') ? 'pending' : 'classes';
  drawAdmin();
}

async function refreshAdmin() {
  try { await loadAdminData(); } catch (e) { alert(t('err.generic')); }
  drawAdmin();
}

async function act(promise) {
  try { await check(promise); } catch (e) { alert(t('err.generic')); }
  await refreshAdmin();
}

function drawAdmin() {
  const pendingN = db.profiles.filter((p) => p.role === 'pending').length;
  const tabDefs = [['pending', 'tab.pending'], ['classes', 'tab.classes'], ['students', 'tab.students'], ['accounts', 'tab.accounts'], ['attendance', 'tab.attendance']];
  const tabs = h('div', { class: 'tabs', role: 'tablist' }, tabDefs.map(([id, key]) => h('button', {
    type: 'button', role: 'tab', 'aria-selected': String(adminState.tab === id),
    onclick: () => { adminState.tab = id; drawAdmin(); },
  }, t(key), id === 'pending' && pendingN ? h('span', { class: 'count', text: pendingN }) : null)));

  const body = {
    pending: adminPending, classes: adminClasses, students: adminStudents, accounts: adminAccounts,
    attendance: () => attendanceTaker(db.classes.filter((c) => c.active), adminState.attendance),
  }[adminState.tab]();
  render(pageHead(t('admin.title'), t('hello', { name: me.full_name })), tabs, body);
}

const people = (role) => db.profiles.filter((p) => p.role === role).sort(byName);
function personLabel(p) { return p.full_name + (p.phone ? ' · ' + fmtPhone(p.phone) : ''); }

function adminPending() {
  const list = people('pending').sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (!list.length) return h('div', { class: 'card' }, h('p', { text: t('pending.none') }));
  return h('div', { class: 'card' }, h('div', { class: 'list' }, list.map((p) => h('div', { class: 'item' },
    h('div', { class: 'item-main' }, h('strong', { text: p.full_name }), h('span', { text: fmtPhone(p.phone) + ' · ' + t('signedUp', { date: fmtDate(p.created_at.slice(0, 10), false) }) })),
    h('div', { class: 'actions', style: 'margin:0' },
      h('button', { type: 'button', class: 'btn btn-primary btn-sm', text: t('approve.parent'), onclick: () => act(sb.from('profiles').update({ role: 'parent' }).eq('id', p.id)) }),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('approve.teacher'), onclick: () => act(sb.from('profiles').update({ role: 'teacher' }).eq('id', p.id)) }),
      h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: t('reject'), onclick: () => act(sb.from('profiles').update({ role: 'rejected' }).eq('id', p.id)) }))))));
}

function chip(label, onRemove) {
  return h('span', { class: 'chip' }, label, h('button', { type: 'button', 'aria-label': t('remove', { name: label }), text: '×', onclick: onRemove }));
}

function addPicker(placeholderKey, options, onAdd) {
  if (!options.length) return null;
  const sel = h('select', { 'aria-label': t(placeholderKey) }, h('option', { value: '', text: t(placeholderKey) }), options.map(([v, label]) => h('option', { value: v, text: label })));
  return h('div', { class: 'add-row' }, sel,
    h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('add'), onclick: () => { if (sel.value) onAdd(sel.value); } }));
}

function adminClasses() {
  const name = h('input', { type: 'text', maxlength: '80', placeholder: t('class.namePh') });
  const sched = h('input', { type: 'text', maxlength: '120', placeholder: t('class.schedulePh') });
  const addBtn = h('button', { type: 'submit', class: 'btn btn-primary', text: t('class.add') });
  const form = h('form', { class: 'card', novalidate: true },
    h('h2', { text: t('class.add') }),
    h('div', { class: 'row' }, field('c-name', 'class.name', name), field('c-sched', 'class.schedule', sched), addBtn));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!setErr(name, name.value.trim() ? null : 'class.name')) return;
    busy(addBtn, true);
    act(sb.from('classes').insert({ name: name.value.trim(), schedule: sched.value.trim() }));
  });

  const teachers = people('teacher');
  const classes = db.classes.slice().sort(byName);
  const cards = classes.map((c) => {
    const tIds = db.classTeachers.filter((x) => x.class_id === c.id).map((x) => x.teacher_id);
    const sIds = db.classStudents.filter((x) => x.class_id === c.id).map((x) => x.student_id);
    const studentsIn = sIds.map((id) => db.student[id]).filter(Boolean).sort(byName);
    return h('div', { class: 'class-card' },
      h('h3', { text: c.name }),
      c.schedule ? h('p', { class: 'note', text: c.schedule }) : null,
      h('p', { class: 'label', text: t('class.teachers') }),
      h('div', { class: 'chips' }, tIds.length ? tIds.map((id) => db.byId[id]).filter(Boolean).map((p) =>
        chip(p.full_name, () => act(sb.from('class_teachers').delete().eq('class_id', c.id).eq('teacher_id', p.id)))) : h('span', { class: 'chip-empty', text: t('none') })),
      addPicker('addTeacher', teachers.filter((p) => !tIds.includes(p.id)).map((p) => [p.id, personLabel(p)]),
        (id) => act(sb.from('class_teachers').insert({ class_id: c.id, teacher_id: id }))),
      h('p', { class: 'label', text: t('class.students') + ` (${studentsIn.length})` }),
      h('div', { class: 'chips' }, studentsIn.length ? studentsIn.map((s) =>
        chip(s.full_name, () => act(sb.from('class_students').delete().eq('class_id', c.id).eq('student_id', s.id)))) : h('span', { class: 'chip-empty', text: t('none') })),
      addPicker('addStudent', db.students.filter((s) => !sIds.includes(s.id)).sort(byName).map((s) => [s.id, s.full_name]),
        (id) => act(sb.from('class_students').insert({ class_id: c.id, student_id: id }))),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('class.edit'), onclick: () => {
          const n = prompt(t('class.newName'), c.name);
          if (n == null || !n.trim()) return;
          const s = prompt(t('class.newSchedule'), c.schedule || '');
          if (s == null) return;
          act(sb.from('classes').update({ name: n.trim().slice(0, 80), schedule: s.trim().slice(0, 120) }).eq('id', c.id));
        } }),
        h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: t('class.delete'), onclick: () => {
          if (confirm(t('class.deleteQ', { name: c.name }))) act(sb.from('classes').delete().eq('id', c.id));
        } })));
  });
  return h('div', null, form, h('section', { class: 'card' }, h('h2', { text: t('tab.classes') }),
    cards.length ? cards : h('p', { class: 'note', text: t('class.none') })));
}

function adminStudents() {
  const name = h('input', { type: 'text', maxlength: '80' });
  const cls = h('select', null, h('option', { value: '', text: t('choose') }), db.classes.slice().sort(byName).map((c) => h('option', { value: c.id, text: c.name })));
  const addBtn = h('button', { type: 'submit', class: 'btn btn-primary', text: t('student.add') });
  const form = h('form', { class: 'card', novalidate: true },
    h('h2', { text: t('student.add') }),
    h('div', { class: 'row' }, field('st-name', 'student.name', name), field('st-class', 'student.class', cls), addBtn));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!setErr(name, name.value.trim().length >= 2 ? null : 'err.name')) return;
    busy(addBtn, true);
    try {
      const s = await check(sb.from('students').insert({ full_name: name.value.trim() }).select('id').single());
      if (cls.value) await check(sb.from('class_students').insert({ class_id: cls.value, student_id: s.id }));
    } catch (err) { alert(t('err.generic')); }
    await refreshAdmin();
  });

  const parents = people('parent');
  const cards = db.students.slice().sort(byName).map((s) => {
    const pIds = db.studentParents.filter((x) => x.student_id === s.id).map((x) => x.parent_id);
    const cNames = db.classStudents.filter((x) => x.student_id === s.id).map((x) => db.class[x.class_id]).filter(Boolean).map((c) => c.name);
    return h('div', { class: 'student-card' },
      h('h3', { text: s.full_name }),
      h('p', { class: 'note', text: t('student.classes') + ': ' + (cNames.join(', ') || t('noClass')) }),
      h('p', { class: 'label', text: t('student.parents') }),
      h('div', { class: 'chips' }, pIds.length ? pIds.map((id) => db.byId[id]).filter(Boolean).map((p) =>
        chip(personLabel(p), () => act(sb.from('student_parents').delete().eq('student_id', s.id).eq('parent_id', p.id)))) : h('span', { class: 'chip-empty', text: t('none') })),
      addPicker('addParent', parents.filter((p) => !pIds.includes(p.id)).map((p) => [p.id, personLabel(p)]),
        (id) => act(sb.from('student_parents').insert({ student_id: s.id, parent_id: id }))),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('student.edit'), onclick: () => {
          const n = prompt(t('student.newName'), s.full_name);
          if (n == null || n.trim().length < 2) return;
          act(sb.from('students').update({ full_name: n.trim().slice(0, 80) }).eq('id', s.id));
        } }),
        h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: t('student.delete'), onclick: () => {
          if (confirm(t('student.deleteQ', { name: s.full_name }))) act(sb.from('students').delete().eq('id', s.id));
        } })));
  });
  return h('div', null, form, h('section', { class: 'card' }, h('h2', { text: t('tab.students') }),
    cards.length ? cards : h('p', { class: 'note', text: t('student.none') })));
}

async function callAdminFn(payload) {
  const { data: { session } } = await sb.auth.getSession();
  const res = await fetch(SUPABASE_URL + '/functions/v1/admin-users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + (session ? session.access_token : '') },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('admin-users ' + res.status);
}

function adminAccounts() {
  const list = db.profiles.filter((p) => p.role !== 'pending').sort(byName);
  if (!list.length) return h('div', { class: 'card' }, h('p', { text: t('acc.none') }));
  return h('div', { class: 'card' }, h('div', { class: 'list' }, list.map((p) => {
    const isMe = p.id === me.id;
    return h('div', { class: 'item' },
      h('div', { class: 'item-main' },
        h('strong', null, p.full_name, isMe ? ' ' + t('acc.you') : ''),
        h('span', { text: t('role.' + p.role) + (p.phone ? ' · ' + fmtPhone(p.phone) : '') })),
      h('div', { class: 'actions', style: 'margin:0' },
        p.role === 'teacher' ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('acc.makeParent'), onclick: () => act(sb.from('profiles').update({ role: 'parent' }).eq('id', p.id)) }) : null,
        p.role === 'parent' || p.role === 'rejected' ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('acc.makeTeacher'), onclick: () => act(sb.from('profiles').update({ role: 'teacher' }).eq('id', p.id)) }) : null,
        p.role === 'rejected' ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('acc.makeParent'), onclick: () => act(sb.from('profiles').update({ role: 'parent' }).eq('id', p.id)) }) : null,
        h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: t('acc.reset'), onclick: async () => {
          const pw = prompt(t('acc.resetQ', { name: p.full_name }));
          if (pw == null) return;
          if (pw.length < 8) { alert(t('err.password')); return; }
          try { await callAdminFn({ action: 'reset_password', user_id: p.id, password: pw }); alert(t('acc.resetDone', { name: p.full_name })); }
          catch (e) { alert(t('err.generic')); }
        } }),
        isMe ? null : h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: t('acc.delete'), onclick: async () => {
          if (!confirm(t('acc.deleteQ', { name: p.full_name }))) return;
          try { await callAdminFn({ action: 'delete_user', user_id: p.id }); } catch (e) { alert(t('err.generic')); }
          await refreshAdmin();
        } })));
  })));
}

start();
