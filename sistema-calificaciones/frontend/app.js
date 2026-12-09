(() => {
  'use strict';

  const STORAGE_KEY = 'aula-local-v1';
  const COLORS = ['#4f46e5', '#0d9488', '#ed9a28', '#a66be3'];
  const ACTIVITY_TYPES = ['Examen', 'Tarea', 'Proyecto', 'Participación', 'Práctica', 'Otra'];
  const PAGES = {
    dashboard: ['Resumen general', 'Una mirada clara al desempeño de tus estudiantes.'],
    estudiantes: ['Estudiantes', 'Organiza tu grupo y consulta su avance académico.'],
    materias: ['Materias', 'Cada materia, sus actividades y sus resultados.'],
    actividades: ['Actividades', 'Define las evidencias que forman cada evaluación.'],
    calificaciones: ['Calificaciones', 'Captura las notas y guarda tus cambios al terminar.'],
    estadisticas: ['Estadísticas', 'Compara los resultados completos de esta vista local.'],
    reportes: ['Reportes', 'Consulta, filtra y exporta el avance de tus estudiantes.'],
    ajustes: ['Ajustes', 'Configura esta vista previa y conoce su alcance.']
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const uid = prefix => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const number = value => Number.isFinite(value) ? value.toLocaleString('es-MX', { maximumFractionDigits: 1, minimumFractionDigits: 1 }) : '—';
  const today = () => new Date().toLocaleDateString('en-CA');
  const dateText = value => new Date(`${value}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  const initials = name => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  let storageAvailable = true;
  let startupMessage = '';

  function examples() {
    const names = ['Ana Sofía García', 'Diego Martínez', 'Valentina López', 'Santiago Hernández', 'Camila Rodríguez', 'Mateo Pérez', 'Mariana González', 'Leonardo Sánchez', 'Renata Ramírez', 'Emiliano Torres', 'Lucía Flores', 'Sebastián Rivera'];
    const students = names.map((name, index) => ({ id: `s${index + 1}`, code: `2026${String(index + 1).padStart(3, '0')}`, name, group: index < 6 ? '3° A' : '3° B' }));
    const subjects = [
      { id: 'm1', code: 'MAT-301', name: 'Matemáticas', teacher: 'Laura Méndez', group: 'Todos', color: COLORS[0] },
      { id: 'm2', code: 'ESP-301', name: 'Español', teacher: 'Carlos Ruiz', group: 'Todos', color: COLORS[1] },
      { id: 'm3', code: 'CIE-301', name: 'Ciencias', teacher: 'Patricia Luna', group: 'Todos', color: COLORS[2] },
      { id: 'm4', code: 'HIS-301', name: 'Historia', teacher: 'Andrés Vega', group: 'Todos', color: COLORS[3] }
    ];
    const activities = subjects.flatMap((subject, index) => [
      { id: `a${index}-1`, subjectId: subject.id, title: 'Evaluación del primer parcial', type: 'Examen', date: '2026-11-20', weight: 30, description: 'Conceptos y ejercicios del primer bloque.' },
      { id: `a${index}-2`, subjectId: subject.id, title: 'Actividades en clase', type: 'Tarea', date: '2026-11-27', weight: 30, description: 'Portafolio de ejercicios y participación.' },
      { id: `a${index}-3`, subjectId: subject.id, title: 'Proyecto integrador', type: 'Proyecto', date: '2026-12-04', weight: 40, description: 'Aplicación de los conocimientos del periodo.' }
    ]);
    const grades = {};
    activities.forEach((activity, activityIndex) => {
      grades[activity.id] = {};
      students.forEach((student, studentIndex) => {
        if (!((studentIndex === 3 || studentIndex === 8) && activityIndex % 3 === 2) && !(studentIndex === 10 && activityIndex === 7)) {
          grades[activity.id][student.id] = Math.min(100, 57 + ((studentIndex * 7 + activityIndex * 5 + 16) % 42));
        }
      });
    });
    return { version: 1, students, subjects, activities, grades, settings: { threshold: 70 }, events: [
      { id: 'e1', text: 'Datos de ejemplo listos para explorar', time: '2026-12-07T09:00:00' },
      { id: 'e2', text: 'Se agregaron los proyectos integradores', time: '2026-12-04T11:20:00' },
      { id: 'e3', text: 'Se registraron las actividades de clase', time: '2026-11-27T10:30:00' }
    ] };
  }

  function isValidData(value) {
    if (!value || value.version !== 1 || !Array.isArray(value.students) || !Array.isArray(value.subjects) || !Array.isArray(value.activities) || !value.grades || typeof value.grades !== 'object' || Array.isArray(value.grades)) return false;
    const arrays = [value.students, value.subjects, value.activities];
    if (arrays.some(items => items.length > 20000 || new Set(items.map(item => item?.id)).size !== items.length)) return false;
    if (!value.students.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.code === 'string' && typeof item.group === 'string')) return false;
    if (!value.subjects.every(item => item && typeof item.id === 'string' && typeof item.name === 'string' && typeof item.code === 'string' && typeof item.teacher === 'string' && typeof item.group === 'string')) return false;
    if (!value.activities.every(item => item && typeof item.id === 'string' && value.subjects.some(subject => subject.id === item.subjectId) && typeof item.title === 'string' && typeof item.type === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isFinite(item.weight) && item.weight > 0 && item.weight <= 100)) return false;
    return true;
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return examples();
      const parsed = JSON.parse(saved);
      if (!isValidData(parsed)) throw new Error('Formato no válido');
      parsed.settings = { threshold: Number.isFinite(parsed.settings?.threshold) && parsed.settings.threshold >= 0 && parsed.settings.threshold <= 100 ? parsed.settings.threshold : 70 };
      parsed.subjects.forEach((subject, index) => { subject.color = COLORS[index % COLORS.length]; });
      parsed.events = Array.isArray(parsed.events) ? parsed.events.filter(event => event && typeof event.text === 'string' && typeof event.time === 'string').slice(0, 30) : [];
      for (const activity of parsed.activities) {
        const row = parsed.grades[activity.id];
        if (!row || typeof row !== 'object' || Array.isArray(row)) parsed.grades[activity.id] = {};
        for (const [studentId, grade] of Object.entries(parsed.grades[activity.id])) {
          if (!parsed.students.some(student => student.id === studentId) || !Number.isFinite(grade) || grade < 0 || grade > 100) delete parsed.grades[activity.id][studentId];
        }
      }
      return parsed;
    } catch (error) {
      startupMessage = 'No se pudieron leer los datos guardados. Se cargaron los ejemplos; exporta tus cambios antes de cerrar.';
      storageAvailable = false;
      return examples();
    }
  }

  let data = loadData();
  const state = { page: PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard', query: '', group: '', subject: '', type: '', reportSubject: '', gradeSubject: data.subjects[0]?.id || '', dirty: false, draftGrades: null };
  const mobileMenu = window.matchMedia('(max-width: 760px)');
  let modalSubmit = null;
  let toastTimer;

  function setSidebarOpen(open, { focusToggle = false, focusFirst = false } = {}) {
    const sidebar = $('#app-sidebar');
    const toggle = $('#sidebar-toggle');
    const isOpen = mobileMenu.matches && open;
    document.body.classList.toggle('sidebar-open', isOpen);
    sidebar.inert = mobileMenu.matches && !isOpen;
    toggle?.setAttribute('aria-expanded', String(isOpen));
    if (focusToggle && mobileMenu.matches) toggle?.focus();
    if (focusFirst && isOpen) sidebar.querySelector('[data-page]')?.focus();
  }

  function syncSidebarViewport() {
    const focusWouldBeHidden = mobileMenu.matches && !document.body.classList.contains('sidebar-open') && $('#app-sidebar').contains(document.activeElement);
    setSidebarOpen(mobileMenu.matches && document.body.classList.contains('sidebar-open'), { focusToggle: focusWouldBeHidden });
    if (!mobileMenu.matches && document.activeElement === $('#sidebar-toggle')) $('#main-content').focus({ preventScroll: true });
  }

  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('visible', 'show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('visible', 'show'), 5000);
  }

  function persist(message, eventText) {
    if (eventText) data.events.unshift({ id: uid('e'), text: eventText, time: new Date().toISOString() });
    data.events = data.events.slice(0, 30);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      storageAvailable = true;
    } catch (error) {
      storageAvailable = false;
    }
    if (message) toast(message + (storageAvailable ? '' : ' El navegador no permite guardar: los cambios durarán solo esta sesión. Exporta un reporte.'));
  }

  const subjectActivities = subjectId => data.activities.filter(activity => activity.subjectId === subjectId);
  const subjectStudents = subject => data.students.filter(student => subject.group === 'Todos' || student.group === subject.group);
  const studentSubjects = student => data.subjects.filter(subject => subject.group === 'Todos' || subject.group === student.group);
  const gradeFor = (activity, student, source = data.grades) => Number.isFinite(source[activity.id]?.[student.id]) ? source[activity.id][student.id] : null;

  function result(student, subject, source = data.grades) {
    const activities = subjectActivities(subject.id);
    const weight = activities.reduce((sum, activity) => sum + activity.weight, 0);
    const captured = activities.filter(activity => gradeFor(activity, student, source) !== null).length;
    const complete = activities.length > 0 && captured === activities.length && Math.abs(weight - 100) < 0.001;
    const score = complete ? activities.reduce((sum, activity) => sum + gradeFor(activity, student, source) * activity.weight / 100, 0) : null;
    return { score, complete, captured, total: activities.length, weight };
  }

  function studentResult(student) {
    const subjects = studentSubjects(student);
    const results = subjects.map(subject => result(student, subject));
    const completed = results.filter(item => item.complete);
    const complete = subjects.length > 0 && completed.length === subjects.length;
    return { complete, score: complete ? completed.reduce((sum, item) => sum + item.score, 0) / completed.length : null, completed: completed.length, total: subjects.length };
  }

  function allResults() {
    return data.subjects.flatMap(subject => subjectStudents(subject).map(student => ({ student, subject, ...result(student, subject) })));
  }

  function overview() {
    const results = allResults();
    const completed = results.filter(item => item.complete);
    const slots = results.reduce((sum, item) => sum + item.total, 0);
    const captured = results.reduce((sum, item) => sum + item.captured, 0);
    const passed = completed.filter(item => item.score >= data.settings.threshold).length;
    return { completed, results, slots, captured, pending: slots - captured, average: completed.length ? completed.reduce((sum, item) => sum + item.score, 0) / completed.length : null, passed, failed: completed.length - passed, pendingResults: results.length - completed.length };
  }

  const badge = (text, kind = 'neutral') => `<span class="badge ${kind}">${esc(text)}</span>`;
  const resultBadge = item => !item.complete ? badge('Pendiente', 'warning') : badge(item.score >= data.settings.threshold ? 'Aprobado' : 'Por mejorar', item.score >= data.settings.threshold ? 'success' : 'danger');
  const studentCell = student => `<div class="student-cell"><span class="avatar" style="--avatar-color:${COLORS[data.students.indexOf(student) % COLORS.length]}">${esc(initials(student.name))}</span><div><strong>${esc(student.name)}</strong><span class="cell-secondary">${esc(student.code)}</span></div></div>`;
  const actionButton = (action, id, label, name, danger = false) => `<button type="button" class="icon-btn${danger ? ' danger' : ''}" data-action="${action}" data-id="${esc(id)}" aria-label="${esc(label)}" title="${esc(label)}">${icon(name)}</button>`;
  const empty = (title, copy, action = '', label = '') => `<div class="empty-state">${icon('book')}<h3>${esc(title)}</h3><p>${esc(copy)}</p>${action ? `<button class="btn btn-primary" data-action="${action}">${icon('plus')}${esc(label)}</button>` : ''}</div>`;
  const groups = () => [...new Set(data.students.map(student => student.group).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const groupOptions = selected => `<option value="">Todos los grupos</option>${groups().map(group => `<option value="${esc(group)}"${selected === group ? ' selected' : ''}>${esc(group)}</option>`).join('')}`;
  const subjectOptions = (selected, all = true) => `${all ? '<option value="">Todas las materias</option>' : ''}${data.subjects.map(subject => `<option value="${esc(subject.id)}"${selected === subject.id ? ' selected' : ''}>${esc(subject.name)}</option>`).join('')}`;
  const panelHeader = (title, subtitle = '', extra = '') => `<div class="panel-header"><div><h2 class="panel-title">${esc(title)}</h2>${subtitle ? `<p class="panel-subtitle">${esc(subtitle)}</p>` : ''}</div>${extra}</div>`;
  const localSearch = placeholder => `<label class="search-field">${icon('search')}<input id="page-search" type="search" data-filter="query" value="${esc(state.query)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}"></label>`;

  function filteredStudents(subject = null) {
    const list = subject ? subjectStudents(subject) : data.students;
    const query = state.query.trim().toLocaleLowerCase('es');
    return list.filter(student => (!state.group || student.group === state.group) && (!query || `${student.name} ${student.code} ${student.group}`.toLocaleLowerCase('es').includes(query)));
  }

  function metrics() {
    const stats = overview();
    const items = [
      { label: 'Estudiantes', value: data.students.length, icon: 'users', kind: 'purple', foot: `${groups().length} grupos registrados`, detail: 'En tu lista local' },
      { label: 'Promedio general', value: number(stats.average), icon: 'trending', kind: 'teal', foot: `${stats.completed.length} resultados completos`, detail: 'Escala de 0 a 100' },
      { label: 'Notas pendientes', value: stats.pending, icon: 'clock', kind: 'amber', foot: `${stats.captured} de ${stats.slots} notas capturadas`, detail: 'Por registrar' },
      { label: 'Tasa de aprobación', value: stats.completed.length ? `${Math.round(stats.passed / stats.completed.length * 100)}%` : '—', icon: 'check-circle', kind: 'blue', foot: `Umbral de vista previa: ${data.settings.threshold}`, detail: 'Solo resultados completos' }
    ];
    return `<section class="metrics-grid" aria-label="Indicadores generales">${items.map(item => `<article class="metric-card ${item.kind}"><div class="metric-top"><span class="metric-label">${item.label}</span><span class="metric-icon">${icon(item.icon)}</span></div><div class="metric-value">${item.value}</div><div class="metric-foot">${esc(item.foot)}</div><span class="metric-detail">${esc(item.detail)}</span></article>`).join('')}</section>`;
  }

  function subjectChart() {
    return `<div class="chart-bars" role="img" aria-label="Promedio por materia. Solo se incluyen resultados completos.">${data.subjects.map((subject, index) => {
      const scores = subjectStudents(subject).map(student => result(student, subject)).filter(item => item.complete).map(item => item.score);
      const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;
      return `<div class="chart-bar"><div class="chart-bar-value">${number(average)}</div><div class="chart-bar-track"><div class="chart-bar-fill" style="height:${average ?? 0}%;background:${COLORS[index % COLORS.length]}"></div></div><span class="chart-bar-label">${esc(subject.name)}</span></div>`;
    }).join('')}</div><div class="chart-axis"><span>Escala 0–100</span><span>Resultados completos</span></div>`;
  }

  function distribution() {
    const stats = overview();
    const total = stats.results.length;
    const a = total ? stats.passed / total * 100 : 0;
    const b = total ? (stats.passed + stats.failed) / total * 100 : 0;
    return `<div class="distribution"><div class="donut-chart" style="background:conic-gradient(#1baf83 0% ${a}%,#ef8b68 ${a}% ${b}%,#e5e7ef ${b}% 100%)" role="img" aria-label="${stats.passed} aprobados, ${stats.failed} por mejorar, ${stats.pendingResults} pendientes"><div class="donut-center"><strong>${total}</strong><span>resultados</span></div></div><div class="donut-legend">${[['Aprobados', stats.passed, '#1baf83'], ['Por mejorar', stats.failed, '#ef8b68'], ['Pendientes', stats.pendingResults, '#e5e7ef']].map(([name, count, color]) => `<div class="legend-row"><span class="legend-dot" style="background:${color}"></span><span>${name}</span><strong>${count}</strong></div>`).join('')}</div></div><p class="local-note">Cada resultado corresponde a un estudiante y una materia.</p>`;
  }

  function studentTable(students, editable = false) {
    if (!students.length) return empty(data.students.length ? 'No hay coincidencias' : 'Tu lista está lista para comenzar', data.students.length ? 'Prueba otro nombre, matrícula o grupo.' : 'Agrega al primer estudiante para registrar su avance.', data.students.length ? '' : 'add-student', 'Nuevo estudiante');
    return `<div class="table-scroll"><table class="data-table"><thead><tr><th>Estudiante</th><th>Grupo</th><th>Promedio final</th><th>Estado</th>${editable ? '<th class="align-right">Acciones</th>' : '<th>Avance</th>'}</tr></thead><tbody>${students.map(student => {
      const item = studentResult(student);
      return `<tr><td>${studentCell(student)}</td><td>${badge(student.group)}</td><td><strong class="score-value">${number(item.score)}</strong></td><td>${resultBadge(item)}</td><td>${editable ? `<div class="row-actions">${actionButton('edit-student', student.id, `Editar a ${student.name}`, 'edit')}${actionButton('delete-student', student.id, `Eliminar a ${student.name}`, 'trash', true)}</div>` : `<div class="summary-progress"><span>${item.completed}/${item.total} materias</span><div class="progress-track"><div class="progress-fill" style="width:${item.total ? item.completed / item.total * 100 : 0}%"></div></div></div>`}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  function dashboard() {
    return `${metrics()}<section class="dashboard-grid"><article class="panel">${panelHeader('Promedio por materia', 'Así se distribuye el desempeño del grupo.', `<button class="btn btn-ghost" data-action="statistics">Ver detalle ${icon('chevron')}</button>`)}${data.subjects.length ? subjectChart() : empty('Todavía no hay materias', 'Agrega una materia para ver su promedio.', 'add-subject', 'Nueva materia')}</article><article class="panel">${panelHeader('Estado de evaluación', 'Un panorama de los resultados actuales.')}${distribution()}</article></section><section class="dashboard-grid lower-grid"><article class="panel table-panel">${panelHeader('Tus estudiantes', `${data.students.length} estudiantes · vista de los primeros 5`, `<button class="btn btn-ghost" data-action="all-students">Ver todos ${icon('chevron')}</button>`)}${studentTable(data.students.slice(0, 5))}</article><article class="panel activity-panel">${panelHeader('Actividad reciente', 'Los últimos cambios en este navegador.')}<div class="activity-list">${data.events.length ? data.events.slice(0, 4).map((event, index) => `<div class="activity-item"><span class="activity-dot ${index === 0 ? 'active' : ''}">${icon(index === 0 ? 'check' : 'clock')}</span><div class="activity-copy"><p>${esc(event.text)}</p><span class="activity-time">${esc(new Date(event.time).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }))}</span></div></div>`).join('') : '<p class="text-muted">Tus próximos cambios aparecerán aquí.</p>'}</div><div class="activity-footer">${icon('help')}<span>Datos de ejemplo · vista local</span></div></article></section>`;
  }

  function studentsPage() {
    return `<section class="panel table-panel">${panelHeader('Lista de estudiantes', `${data.students.length} registros en este navegador`)}<div class="table-tools">${localSearch('Buscar estudiante o matrícula…')}<select class="filter-select" data-filter="group" aria-label="Filtrar por grupo">${groupOptions(state.group)}</select><span class="table-count">${filteredStudents().length} resultados</span></div>${studentTable(filteredStudents(), true)}</section><p class="local-note">El promedio final queda pendiente hasta completar todas las materias del grupo y sus ponderaciones.</p>`;
  }

  function subjectsPage() {
    const query = state.query.toLocaleLowerCase('es').trim();
    const subjects = data.subjects.filter(subject => (!state.group || subject.group === state.group || subject.group === 'Todos') && (!query || `${subject.name} ${subject.code} ${subject.teacher}`.toLocaleLowerCase('es').includes(query)));
    return `<section class="panel">${panelHeader('Catálogo de materias', 'Las ponderaciones se administran en Actividades.')}<div class="table-tools">${localSearch('Buscar materia, código o docente…')}<select class="filter-select" data-filter="group" aria-label="Filtrar por grupo">${groupOptions(state.group)}</select></div>${subjects.length ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>Materia</th><th>Docente</th><th>Grupo</th><th>Actividades</th><th>Ponderación</th><th class="align-right">Acciones</th></tr></thead><tbody>${subjects.map((subject, index) => {
      const activities = subjectActivities(subject.id);
      const weight = activities.reduce((sum, activity) => sum + activity.weight, 0);
      return `<tr><td><div class="student-cell"><span class="subject-dot" style="background:${COLORS[index % COLORS.length]}">${icon('book')}</span><div><strong>${esc(subject.name)}</strong><span class="cell-secondary">${esc(subject.code)}</span></div></div></td><td>${esc(subject.teacher || 'Sin asignar')}</td><td>${badge(subject.group)}</td><td>${activities.length}</td><td>${badge(`${number(weight)}%`, Math.abs(weight - 100) < .001 ? 'success' : 'warning')}</td><td><div class="row-actions">${actionButton('edit-subject', subject.id, `Editar ${subject.name}`, 'edit')}${actionButton('delete-subject', subject.id, `Eliminar ${subject.name}`, 'trash', true)}</div></td></tr>`;
    }).join('')}</tbody></table></div>` : empty('No hay materias para mostrar', 'Crea una materia o modifica los filtros.', 'add-subject', 'Nueva materia')}</section>`;
  }

  function activitiesPage() {
    const query = state.query.trim().toLocaleLowerCase('es');
    const activities = data.activities.filter(activity => (!state.subject || activity.subjectId === state.subject) && (!state.type || activity.type === state.type) && (!query || activity.title.toLocaleLowerCase('es').includes(query)));
    return `<section class="panel">${panelHeader('Actividades de evaluación', 'Cada materia debe sumar 100% para cerrar sus resultados.')}<div class="table-tools">${localSearch('Buscar actividad…')}<select class="filter-select" data-filter="subject" aria-label="Filtrar por materia">${subjectOptions(state.subject)}</select><select class="filter-select" data-filter="type" aria-label="Filtrar por tipo"><option value="">Todos los tipos</option>${ACTIVITY_TYPES.map(type => `<option${state.type === type ? ' selected' : ''}>${type}</option>`).join('')}</select></div>${activities.length ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>Actividad</th><th>Materia</th><th>Tipo</th><th>Entrega</th><th>Peso</th><th class="align-right">Acciones</th></tr></thead><tbody>${activities.map(activity => `<tr><td><strong>${esc(activity.title)}</strong><span class="cell-secondary">${esc(activity.description || 'Sin descripción')}</span></td><td>${esc(data.subjects.find(subject => subject.id === activity.subjectId)?.name || '')}</td><td>${badge(activity.type)}</td><td>${esc(dateText(activity.date))}</td><td><span class="weight-pill">${number(activity.weight)}%</span></td><td><div class="row-actions">${actionButton('edit-activity', activity.id, `Editar ${activity.title}`, 'edit')}${actionButton('delete-activity', activity.id, `Eliminar ${activity.title}`, 'trash', true)}</div></td></tr>`).join('')}</tbody></table></div>` : empty('Todavía no hay actividades aquí', 'Agrega una actividad o cambia los filtros.', 'add-activity', 'Nueva actividad')}</section>`;
  }

  function gradesPage() {
    const subject = data.subjects.find(item => item.id === state.gradeSubject) || data.subjects[0];
    if (!subject) return `<section class="panel">${empty('Agrega tu primera materia', 'Después podrás definir sus actividades y capturar calificaciones.', 'add-subject', 'Nueva materia')}</section>`;
    state.gradeSubject = subject.id;
    const activities = subjectActivities(subject.id);
    if (!state.draftGrades) state.draftGrades = JSON.parse(JSON.stringify(data.grades));
    const students = subjectStudents(subject);
    const weight = activities.reduce((sum, item) => sum + item.weight, 0);
    return `<section class="panel table-panel">${panelHeader('Registro de calificaciones', 'Escala de 0 a 100. Deja una celda vacía para conservarla pendiente.', `<span id="grade-save-status" class="badge ${state.dirty ? 'warning' : 'neutral'}">${state.dirty ? 'Cambios sin guardar' : 'Sin cambios pendientes'}</span>`)}<div class="table-tools"><label class="field inline-field"><span>Materia</span><select id="grade-subject">${subjectOptions(subject.id, false)}</select></label><span class="table-count">${students.length} estudiantes · ${activities.length} actividades</span>${badge(`Ponderación: ${number(weight)}%`, Math.abs(weight - 100) < .001 ? 'success' : 'warning')}</div>${Math.abs(weight - 100) >= .001 ? '<p class="notice warning">Esta materia debe sumar 100% de ponderación para generar resultados finales.</p>' : ''}${activities.length && students.length ? `<form id="grades-form"><div class="table-scroll"><table class="data-table grades-table"><thead><tr><th>Estudiante</th>${activities.map(activity => `<th>${esc(activity.title)}<span class="cell-secondary">${esc(activity.type)} · ${number(activity.weight)}%</span></th>`).join('')}<th>Resultado</th></tr></thead><tbody>${students.map(student => {
      const item = result(student, subject, state.draftGrades);
      return `<tr><td>${studentCell(student)}</td>${activities.map(activity => `<td><input class="score-input" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="${gradeFor(activity, student, state.draftGrades) ?? ''}" placeholder="—" data-grade="${esc(activity.id)}" data-student="${esc(student.id)}" aria-label="${esc(`${student.name}, ${activity.title}`)}"></td>`).join('')}<td data-grade-result="${esc(student.id)}"><strong>${number(item.score)}</strong><span class="cell-secondary">${item.complete ? (item.score >= data.settings.threshold ? 'Aprobado' : 'Por mejorar') : `Pendiente (${item.captured}/${item.total})`}</span></td></tr>`;
    }).join('')}</tbody></table></div><div class="form-actions"><span class="text-muted">Los cambios se guardan únicamente al pulsar Guardar.</span><button class="btn btn-primary" type="submit">${icon('check')}Guardar calificaciones</button></div></form>` : empty(activities.length ? 'Sin estudiantes en este grupo' : 'Esta materia aún no tiene actividades', activities.length ? 'Agrega estudiantes o cambia el grupo de la materia.' : 'Agrega actividades y define sus ponderaciones.', activities.length ? 'add-student' : 'add-activity', activities.length ? 'Nuevo estudiante' : 'Nueva actividad')}</section>`;
  }

  function statisticsPage() {
    const stats = overview();
    return `${metrics()}<section class="dashboard-grid"><article class="panel">${panelHeader('Comparativa por materia', 'Promedio de resultados completos.')}${data.subjects.length ? subjectChart() : empty('No hay resultados', 'Agrega materias, actividades y calificaciones.')}</article><article class="panel">${panelHeader('Distribución de resultados', `Umbral configurado: ${data.settings.threshold}/100`)}${distribution()}</article></section><section class="panel table-panel">${panelHeader('Avance por grupo', 'Los promedios incluyen únicamente resultados completos por materia.')}<div class="table-scroll"><table class="data-table"><thead><tr><th>Grupo</th><th>Estudiantes</th><th>Resultados completos</th><th>Pendientes</th><th>Promedio</th><th>Aprobación</th></tr></thead><tbody>${groups().map(group => {
      const results = stats.results.filter(item => item.student.group === group);
      const complete = results.filter(item => item.complete);
      return `<tr><td><strong>${esc(group)}</strong></td><td>${data.students.filter(student => student.group === group).length}</td><td>${complete.length}</td><td>${results.length - complete.length}</td><td><strong>${number(complete.length ? complete.reduce((sum, item) => sum + item.score, 0) / complete.length : null)}</strong></td><td>${complete.length ? `${Math.round(complete.filter(item => item.score >= data.settings.threshold).length / complete.length * 100)}%` : '—'}</td></tr>`;
    }).join('') || '<tr><td colspan="6">No hay grupos registrados.</td></tr>'}</tbody></table></div></section>`;
  }

  function reportRows() {
    return allResults().filter(item => (!state.group || item.student.group === state.group) && (!state.reportSubject || item.subject.id === state.reportSubject) && (!state.query || `${item.student.name} ${item.student.code}`.toLocaleLowerCase('es').includes(state.query.toLocaleLowerCase('es'))));
  }

  function reportsPage() {
    const rows = reportRows();
    const complete = rows.filter(item => item.complete);
    return `<section class="panel table-panel">${panelHeader('Reporte de avance académico', 'Vista local · los resultados pendientes se exportan sin promedio.', `<div class="page-actions"><button class="btn btn-secondary" data-action="print">${icon('file')}Imprimir</button><button class="btn btn-primary" data-action="export">${icon('download')}Exportar CSV</button></div>`)}<div class="table-tools">${localSearch('Buscar estudiante o matrícula…')}<select class="filter-select" data-filter="group" aria-label="Filtrar por grupo">${groupOptions(state.group)}</select><select class="filter-select" data-filter="reportSubject" aria-label="Filtrar por materia">${subjectOptions(state.reportSubject)}</select></div><div class="report-summary"><span><strong>${rows.length}</strong> resultados</span><span><strong>${complete.length}</strong> completos</span><span><strong>${rows.length - complete.length}</strong> pendientes</span></div>${rows.length ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>Estudiante</th><th>Grupo</th><th>Materia</th><th>Notas</th><th>Promedio</th><th>Estado</th></tr></thead><tbody>${rows.map(item => `<tr><td>${studentCell(item.student)}</td><td>${esc(item.student.group)}</td><td>${esc(item.subject.name)}</td><td>${item.captured}/${item.total}</td><td><strong>${number(item.score)}</strong></td><td>${resultBadge(item)}</td></tr>`).join('')}</tbody></table></div>` : empty('No hay resultados para estos filtros', 'Prueba con otro grupo o materia.')}</section><p class="local-note">Cálculo de vista previa: suma de cada nota × su peso / 100. No constituye un reporte oficial.</p>`;
  }

  function settingsPage() {
    return `<div class="settings-grid"><section class="panel">${panelHeader('Criterio de la vista previa', 'Este umbral es configurable y no define una regla académica definitiva.')}<form id="settings-form"><div class="form-grid"><label class="field"><span>Umbral de aprobación (0–100)</span><input type="number" name="threshold" min="0" max="100" step="0.1" required value="${data.settings.threshold}"><small>Solo se aplica a resultados completos.</small></label></div><div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check')}Guardar ajuste</button></div></form></section><section class="panel">${panelHeader('Datos de este navegador', 'Una vista local para explorar la interfaz.')}<p class="settings-copy">${storageAvailable ? 'Tus cambios se conservan en este navegador mediante almacenamiento local.' : 'El almacenamiento local no está disponible. Los cambios durarán solo esta sesión.'} No hay sincronización entre equipos. El reporte CSV exporta los resultados filtrados; no es una copia de seguridad completa.</p><button class="btn btn-secondary" data-action="reset">${icon('clock')}Restaurar datos de ejemplo</button></section><section class="panel settings-scope">${panelHeader('Alcance de esta versión', 'Interfaz funcional · integración del sistema pendiente.')}<div class="detail-grid"><div><h3>Disponible aquí</h3><p>Estudiantes, materias, actividades, captura de notas, estadísticas y reportes CSV. Los datos iniciales son ficticios.</p></div><div><h3>Siguiente integración</h3><p>La conexión con Python/FastAPI, el motor Haskell y MySQL/XAMPP sigue pendiente. Los cálculos actuales se ejecutan en el navegador.</p></div></div><p class="local-note">Las ponderaciones deben sumar 100%. Una nota ausente o una ponderación incompleta conserva el resultado como pendiente.</p></section></div>`;
  }

  function render() {
    if (state.group && !groups().includes(state.group)) state.group = '';
    if (state.subject && !data.subjects.some(subject => subject.id === state.subject)) state.subject = '';
    if (state.reportSubject && !data.subjects.some(subject => subject.id === state.reportSubject)) state.reportSubject = '';
    const [title, subtitle] = PAGES[state.page];
    $('#page-title').textContent = title;
    $('#page-subtitle').textContent = subtitle;
    document.title = `${title} · Sistema de calificaciones`;
    document.querySelectorAll('[data-page]').forEach(button => {
      const active = button.dataset.page === state.page;
      button.classList.toggle('active', active);
      if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
    });
    if ($('#student-count')) $('#student-count').textContent = data.students.length;
    const quick = $('#quick-add');
    if (quick) {
      const actions = { dashboard: ['add-student', 'Nuevo estudiante'], estudiantes: ['add-student', 'Nuevo estudiante'], materias: ['add-subject', 'Nueva materia'], actividades: ['add-activity', 'Nueva actividad'], calificaciones: ['save-grades', 'Guardar cambios'], estadisticas: ['reports', 'Ver reportes'], reportes: ['export', 'Exportar CSV'] };
      const action = actions[state.page];
      quick.hidden = !action;
      if (action) { quick.dataset.action = action[0]; quick.innerHTML = icon(action[0] === 'save-grades' ? 'check' : action[0] === 'export' ? 'download' : action[0] === 'reports' ? 'file' : 'plus') + esc(action[1]); }
    }
    const renderers = { dashboard, estudiantes: studentsPage, materias: subjectsPage, actividades: activitiesPage, calificaciones: gradesPage, estadisticas: statisticsPage, reportes: reportsPage, ajustes: settingsPage };
    $('#main-content').innerHTML = renderers[state.page]();
  }

  function go(page, keepQuery = false, focusContent = true) {
    if (!PAGES[page]) return;
    const perform = () => {
      state.page = page;
      if (!keepQuery) { state.query = ''; if ($('#global-search')) $('#global-search').value = ''; }
      state.dirty = false;
      state.draftGrades = null;
      setSidebarOpen(false);
      history.replaceState(null, '', `#${page}`);
      render();
      if (focusContent) $('#main-content').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    if (state.dirty) confirm('¿Salir sin guardar?', 'Hay calificaciones pendientes de guardar. Al salir se descartarán esos cambios.', perform, 'Salir sin guardar');
    else perform();
  }

  function openDialog(title, body, onSubmit = null) {
    $('#dialog-title').textContent = title;
    $('#dialog-body').innerHTML = body;
    modalSubmit = onSubmit;
    if (!$('#dialog').open) $('#dialog').showModal();
    setTimeout(() => $('#dialog-body input, #dialog-body select, #dialog-body button')?.focus(), 20);
  }
  function closeDialog() { $('#dialog').close(); modalSubmit = null; }
  function confirm(title, message, onConfirm, button = 'Eliminar') {
    openDialog(title, `<p class="dialog-copy">${esc(message)}</p><form id="modal-form"><div class="form-actions"><button type="button" class="btn btn-secondary" data-action="close-dialog">Cancelar</button><button type="submit" class="btn btn-primary${button === 'Eliminar' ? ' btn-danger' : ''}">${esc(button)}</button></div></form>`, () => { closeDialog(); onConfirm(); });
  }
  function field(label, name, value = '', attributes = '') { return `<label class="field"><span>${esc(label)}</span><input name="${name}" value="${esc(value)}" ${attributes}></label>`; }
  const formFooter = (label = 'Guardar') => `<p id="form-error" class="form-error" role="alert"></p><div class="form-actions"><button class="btn btn-secondary" type="button" data-action="close-dialog">Cancelar</button><button class="btn btn-primary" type="submit">${icon('check')}${label}</button></div>`;
  function formError(message) { $('#form-error').textContent = message; }

  function studentDialog(id = '') {
    const student = data.students.find(item => item.id === id);
    openDialog(student ? 'Editar estudiante' : 'Nuevo estudiante', `<form id="modal-form"><div class="form-grid">${field('Nombre completo', 'name', student?.name, 'required maxlength="100" autocomplete="off"')}${field('Matrícula', 'code', student?.code, 'required maxlength="40" autocomplete="off"')}${field('Grupo', 'group', student?.group || '3° A', 'required maxlength="40" list="group-options"')}<datalist id="group-options">${groups().map(group => `<option value="${esc(group)}">`).join('')}</datalist></div>${formFooter()}</form>`, form => {
      const values = Object.fromEntries(new FormData(form));
      for (const key of ['name', 'code', 'group']) values[key] = values[key].trim();
      if (!values.name || !values.code || !values.group) return formError('Completa todos los campos sin dejar solo espacios.');
      if (data.students.some(item => item.id !== id && item.code.toLocaleLowerCase('es') === values.code.toLocaleLowerCase('es'))) return formError('Esa matrícula ya está registrada.');
      if (student) Object.assign(student, values); else data.students.push({ id: uid('s'), ...values });
      closeDialog(); persist('Estudiante guardado.', `${student ? 'Se actualizó' : 'Se agregó'} a ${values.name}`); render();
    });
  }

  function subjectDialog(id = '') {
    const subject = data.subjects.find(item => item.id === id);
    openDialog(subject ? 'Editar materia' : 'Nueva materia', `<form id="modal-form"><div class="form-grid">${field('Nombre de la materia', 'name', subject?.name, 'required maxlength="80"')}${field('Código', 'code', subject?.code, 'required maxlength="30"')}${field('Docente', 'teacher', subject?.teacher, 'maxlength="100"')}<label class="field"><span>Grupo</span><select name="group"><option value="Todos">Todos los grupos</option>${groups().map(group => `<option value="${esc(group)}"${subject?.group === group ? ' selected' : ''}>${esc(group)}</option>`).join('')}${subject && subject.group !== 'Todos' && !groups().includes(subject.group) ? `<option selected>${esc(subject.group)}</option>` : ''}</select></label></div>${subject ? '<p class="local-note">Al cambiar el grupo se conservan las notas guardadas; los resultados solo incluyen a los estudiantes del grupo seleccionado.</p>' : ''}${formFooter()}</form>`, form => {
      const values = Object.fromEntries(new FormData(form));
      for (const key of Object.keys(values)) values[key] = values[key].trim();
      if (!values.name || !values.code) return formError('Escribe el nombre y el código de la materia.');
      if (data.subjects.some(item => item.id !== id && item.code.toLowerCase() === values.code.toLowerCase())) return formError('Ese código de materia ya existe.');
      if (subject) Object.assign(subject, values); else data.subjects.push({ id: uid('m'), color: COLORS[data.subjects.length % COLORS.length], ...values });
      closeDialog(); persist('Materia guardada.', `${subject ? 'Se actualizó' : 'Se creó'} la materia ${values.name}`); render();
    });
  }

  function activityDialog(id = '') {
    if (!data.subjects.length) { toast('Primero agrega una materia.'); return subjectDialog(); }
    const activity = data.activities.find(item => item.id === id);
    const subjectId = activity?.subjectId || (state.page === 'calificaciones' ? state.gradeSubject : state.subject) || data.subjects[0].id;
    openDialog(activity ? 'Editar actividad' : 'Nueva actividad', `<form id="modal-form"><div class="form-grid"><label class="field"><span>Materia</span><select name="subjectId" required>${subjectOptions(subjectId, false)}</select></label><label class="field"><span>Tipo de actividad</span><select name="type">${ACTIVITY_TYPES.map(type => `<option${activity?.type === type ? ' selected' : ''}>${type}</option>`).join('')}</select></label>${field('Nombre de la actividad', 'title', activity?.title, 'required maxlength="100"')}${field('Fecha de entrega', 'date', activity?.date || today(), 'type="date" required')}${field('Peso en el resultado (%)', 'weight', activity?.weight ?? '', 'type="number" required min="0.1" max="100" step="0.1"')}<label class="field full-width"><span>Descripción</span><textarea name="description" rows="3" maxlength="400">${esc(activity?.description || '')}</textarea></label></div><p class="local-note">La suma de los pesos de cada materia no puede superar 100%.</p>${formFooter()}</form>`, form => {
      const values = Object.fromEntries(new FormData(form));
      values.title = values.title.trim(); values.description = values.description.trim(); values.weight = Number(values.weight);
      if (!values.title) return formError('Escribe un nombre para la actividad.');
      if (!data.subjects.some(subject => subject.id === values.subjectId)) return formError('Selecciona una materia válida.');
      if (!Number.isFinite(values.weight) || values.weight <= 0 || values.weight > 100) return formError('El peso debe ser mayor que 0 y hasta 100.');
      const existingWeight = data.activities.filter(item => item.id !== id && item.subjectId === values.subjectId).reduce((sum, item) => sum + item.weight, 0);
      if (existingWeight + values.weight > 100.001) return formError(`Las otras actividades suman ${number(existingWeight)}%. Hay ${number(Math.max(0, 100 - existingWeight))}% disponible.`);
      if (activity) Object.assign(activity, values); else { const newId = uid('a'); data.activities.push({ id: newId, ...values }); data.grades[newId] = {}; }
      state.draftGrades = null;
      closeDialog(); persist('Actividad guardada.', `${activity ? 'Se actualizó' : 'Se creó'} la actividad ${values.title}`); render();
    });
  }

  function deleteItem(kind, id) {
    if (kind === 'student') {
      const student = data.students.find(item => item.id === id); if (!student) return;
      confirm('Eliminar estudiante', `Se eliminará a ${student.name} y todas sus calificaciones de este navegador.`, () => {
        data.students = data.students.filter(item => item.id !== id);
        Object.values(data.grades).forEach(row => delete row[id]);
        persist('Estudiante eliminado.', `Se eliminó a ${student.name}`); render();
      });
    } else if (kind === 'subject') {
      const subject = data.subjects.find(item => item.id === id); if (!subject) return;
      confirm('Eliminar materia', `Se eliminará ${subject.name}, sus ${subjectActivities(id).length} actividades y sus calificaciones.`, () => {
        subjectActivities(id).forEach(activity => delete data.grades[activity.id]);
        data.activities = data.activities.filter(item => item.subjectId !== id);
        data.subjects = data.subjects.filter(item => item.id !== id);
        if (state.gradeSubject === id) state.gradeSubject = data.subjects[0]?.id || '';
        if (state.subject === id) state.subject = '';
        if (state.reportSubject === id) state.reportSubject = '';
        state.draftGrades = null;
        persist('Materia eliminada.', `Se eliminó la materia ${subject.name}`); render();
      });
    } else {
      const activity = data.activities.find(item => item.id === id); if (!activity) return;
      confirm('Eliminar actividad', `Se eliminará “${activity.title}” y sus calificaciones. La materia puede quedar con ponderación incompleta.`, () => {
        data.activities = data.activities.filter(item => item.id !== id); delete data.grades[id]; state.draftGrades = null;
        persist('Actividad eliminada.', `Se eliminó la actividad ${activity.title}`); render();
      });
    }
  }

  function updateDraft(input) {
    const activityId = input.dataset.grade;
    const studentId = input.dataset.student;
    if (!state.draftGrades[activityId]) state.draftGrades[activityId] = {};
    if (input.value === '' || !input.validity.valid) delete state.draftGrades[activityId][studentId];
    else state.draftGrades[activityId][studentId] = Number(input.value);
    state.dirty = true;
    const status = $('#grade-save-status');
    if (status) { status.className = 'badge warning'; status.textContent = 'Cambios sin guardar'; }
    const student = data.students.find(item => item.id === studentId);
    const subject = data.subjects.find(item => item.id === state.gradeSubject);
    const target = [...document.querySelectorAll('[data-grade-result]')].find(element => element.dataset.gradeResult === studentId);
    if (student && subject && target) {
      const item = result(student, subject, state.draftGrades);
      target.innerHTML = `<strong>${number(item.score)}</strong><span class="cell-secondary">${input.validity.valid ? item.complete ? (item.score >= data.settings.threshold ? 'Aprobado' : 'Por mejorar') : `Pendiente (${item.captured}/${item.total})` : 'Nota fuera de rango'}</span>`;
    }
  }

  function saveGrades() {
    const form = $('#grades-form');
    if (!form) return toast('Agrega estudiantes y actividades para capturar calificaciones.');
    if (!form.reportValidity()) return;
    if (!state.dirty) return toast('No hay cambios pendientes.');
    const subject = data.subjects.find(item => item.id === state.gradeSubject);
    const rows = {};
    subjectActivities(subject.id).forEach(activity => { rows[activity.id] = { ...data.grades[activity.id] }; });
    form.querySelectorAll('[data-grade]').forEach(input => {
      if (input.value === '') delete rows[input.dataset.grade][input.dataset.student];
      else rows[input.dataset.grade][input.dataset.student] = Number(input.value);
    });
    Object.assign(data.grades, rows);
    state.dirty = false; state.draftGrades = null;
    persist('Calificaciones guardadas.', `Se guardaron calificaciones de ${subject.name}`); render();
  }

  function exportCSV() {
    const rows = reportRows();
    if (!rows.length) return toast('No hay resultados para exportar con estos filtros.');
    const cell = value => {
      let string = String(value ?? '');
      if (typeof value === 'string' && /^[\s]*[=+@-]/.test(string)) string = `'${string}`;
      return `"${string.replace(/"/g, '""')}"`;
    };
    const records = [['Matrícula', 'Estudiante', 'Grupo', 'Materia', 'Notas capturadas', 'Total de actividades', 'Ponderación total (%)', 'Promedio (0-100)', 'Estado', 'Umbral de vista previa']];
    rows.forEach(item => records.push([item.student.code, item.student.name, item.student.group, item.subject.name, item.captured, item.total, item.weight, item.complete ? Math.round(item.score * 100) / 100 : '', item.complete ? item.score >= data.settings.threshold ? 'Aprobado' : 'Por mejorar' : 'Pendiente', data.settings.threshold]));
    const blob = new Blob(['\ufeff', records.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `reporte-local-${today()}.csv`; document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Se exportaron ${rows.length} resultados de la vista local.`);
  }

  function help() {
    openDialog('Cómo funciona esta vista local', `<div class="dialog-copy"><p>Explora la interfaz con datos ficticios o registra tus propios estudiantes, materias y actividades.</p><p>Define ponderaciones que sumen 100% por materia. Captura notas de 0 a 100 y pulsa <strong>Guardar calificaciones</strong>. Una nota vacía conserva el resultado pendiente.</p><p>Los cambios se guardan en este navegador cuando el almacenamiento local está disponible. Usa <strong>Reportes</strong> para exportar resultados en CSV o imprimirlos.</p><p>Los cálculos actuales son una vista previa realizada en JavaScript. La integración con Python/FastAPI, Haskell y MySQL/XAMPP sigue pendiente.</p></div><div class="form-actions"><button class="btn btn-primary" data-action="close-dialog">Entendido</button></div>`);
  }

  function dispatch(action, id) {
    const actions = {
      'add-student': () => studentDialog(), 'edit-student': () => studentDialog(id), 'delete-student': () => deleteItem('student', id),
      'add-subject': () => subjectDialog(), 'edit-subject': () => subjectDialog(id), 'delete-subject': () => deleteItem('subject', id),
      'add-activity': () => activityDialog(), 'edit-activity': () => activityDialog(id), 'delete-activity': () => deleteItem('activity', id),
      'all-students': () => go('estudiantes'), statistics: () => go('estadisticas'), reports: () => go('reportes'),
      'close-dialog': closeDialog, 'save-grades': saveGrades, export: exportCSV, print: () => window.print(), help,
      reset: () => confirm('¿Restaurar los ejemplos?', 'Se sustituirán todos los estudiantes, materias, actividades y calificaciones locales por los datos ficticios iniciales. Esta acción no se puede deshacer.', () => {
        data = examples(); state.gradeSubject = data.subjects[0].id; state.query = ''; state.group = ''; state.subject = ''; state.reportSubject = ''; state.type = ''; state.draftGrades = null; state.dirty = false;
        if ($('#global-search')) $('#global-search').value = '';
        persist('Se restauraron los datos de ejemplo.'); render();
      }, 'Restaurar ejemplos')
    };
    actions[action]?.();
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button, [data-action]');
    if (!button) return;
    if (button.dataset.page) { event.preventDefault(); return go(button.dataset.page); }
    if (button.dataset.action) { event.preventDefault(); return dispatch(button.dataset.action, button.dataset.id); }
  });
  $('#dialog-close').addEventListener('click', closeDialog);
  $('#dialog').addEventListener('cancel', () => { modalSubmit = null; });
  $('#dialog').addEventListener('click', event => { if (event.target === $('#dialog')) { const rect = $('#dialog').getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeDialog(); } });
  $('#dialog-body').addEventListener('submit', event => { event.preventDefault(); if (modalSubmit && event.target.reportValidity()) modalSubmit(event.target); });
  $('#main-content').addEventListener('submit', event => {
    event.preventDefault();
    if (event.target.id === 'grades-form') saveGrades();
    if (event.target.id === 'settings-form' && event.target.reportValidity()) {
      data.settings.threshold = Number(new FormData(event.target).get('threshold'));
      persist('Umbral de vista previa actualizado.', `Se ajustó el umbral a ${data.settings.threshold}/100`); render();
    }
  });
  $('#main-content').addEventListener('input', event => {
    const target = event.target;
    if (target.dataset.grade) return updateDraft(target);
    if (target.dataset.filter === 'query') {
      const caret = target.selectionStart;
      state.query = target.value; render();
      const search = $('#page-search'); if (search) { search.focus(); search.setSelectionRange(caret, caret); }
    }
  });
  $('#main-content').addEventListener('change', event => {
    const target = event.target;
    if (target.id === 'grade-subject') {
      const newId = target.value;
      const perform = () => { state.gradeSubject = newId; state.draftGrades = null; state.dirty = false; render(); };
      if (state.dirty) { target.value = state.gradeSubject; confirm('¿Cambiar de materia sin guardar?', 'Se descartarán las calificaciones que todavía no has guardado.', perform, 'Descartar y cambiar'); } else perform();
    } else if (target.dataset.filter && target.dataset.filter !== 'query') { state[target.dataset.filter] = target.value; render(); }
  });
  $('#global-search')?.addEventListener('input', event => {
    const query = event.target.value;
    const perform = () => { state.query = query; state.group = ''; if (state.page !== 'estudiantes') go('estudiantes', true, false); else render(); };
    if (state.dirty) confirm('¿Buscar sin guardar?', 'Para abrir la búsqueda se descartarán las calificaciones pendientes de guardar.', perform, 'Descartar y buscar'); else perform();
  });
  $('#sidebar-toggle')?.addEventListener('click', () => {
    const open = !document.body.classList.contains('sidebar-open');
    setSidebarOpen(open, { focusFirst: open, focusToggle: !open });
  });
  $('#sidebar-backdrop')?.addEventListener('click', () => setSidebarOpen(false, { focusToggle: true }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.matches && document.body.classList.contains('sidebar-open') && !$('#dialog').open) {
      event.preventDefault();
      setSidebarOpen(false, { focusToggle: true });
    }
  });
  mobileMenu.addEventListener('change', syncSidebarViewport);
  $('#help-button')?.addEventListener('click', help);
  window.addEventListener('beforeunload', event => { if (state.dirty) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('hashchange', () => { const page = location.hash.slice(1); if (PAGES[page] && page !== state.page) go(page); });
  render();
  syncSidebarViewport();
  if (startupMessage) toast(startupMessage);
})();
