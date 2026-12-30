'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { logout } from '../actions/session';
import { Drawer } from '../drawer';
import { siteNavigationLinks } from '../navigation';
import { usePathname } from 'next/navigation';

const operations = [
  { path: '/coordinacion', title: 'Resumen', detail: 'Pendientes y próximas salidas.' },
  { path: '/coordinacion/convocatorias', title: 'Convocatorias de salida', detail: 'Creá y gestioná las salidas.' },
  { path: '/coordinacion/reuniones', title: 'Reuniones', detail: 'Gestioná reuniones y participantes previstos.' },
  { path: '/coordinacion/informes', title: 'Informes de salida', detail: 'Consultá borradores e informes finalizados.' },
  { path: '/coordinacion/inscripciones', title: 'Solicitudes de inscripción', detail: 'Revisá y resolvé las solicitudes.' },
];

export default function CoordinationNav({ showOperations, showVolunteers, showDemoInbox, showAdministration, showPlaces, showHistory }: {
  showHistory?:boolean; showPlaces?: boolean; showOperations: boolean; showVolunteers: boolean; showDemoInbox: boolean; showAdministration: boolean;
}) {
  const pathname = usePathname();
  const [menuSlot, setMenuSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setMenuSlot(document.getElementById('coordination-mobile-menu-slot'));
  }, []);
  const sections = showOperations ? [...operations] : [];
  if (showVolunteers) sections.push({
    path: '/coordinacion/registro', title: 'Voluntariado', detail: 'Consultá el registro de personas voluntarias.',
  });
  if(showHistory)sections.push({path:'/coordinacion/archivo',title:'Archivo histórico',detail:'Consultá historia principal y reserva documental.'});
  if (showPlaces) sections.push({path:'/coordinacion/lugares',title:'Lugares',detail:'Gestioná lugares y su jerarquía.'});
  if (showAdministration) sections.push({ path: '/coordinacion/administracion', title: 'Administración', detail: 'Gestioná accesos e importaciones.' });
  const items = <ul>
      {sections.map(({ path, title, detail }) => {
        const active = pathname === path || (path !== '/coordinacion' && pathname.startsWith(path + '/')) ||
          (path === '/coordinacion/convocatorias' && (pathname.startsWith('/coordinacion/salidas/') || pathname.startsWith('/coordinacion/colecciones/') || pathname.startsWith('/coordinacion/revisiones/')));
        return <li key={path}>
          <Link href={path} aria-current={active ? (pathname === path ? 'page' : 'true') : undefined}>
            <strong>{title}</strong>
            <span>{detail}</span>
          </Link>
        </li>;
      })}
      {showDemoInbox && <li>
        <Link href="/pruebas/correo">
          <strong>Bandeja de prueba · Demo</strong>
          <span>Consultá los correos de prueba.</span>
        </Link>
      </li>}
    </ul>;

  return <>
    <nav className="coordination-nav coordination-nav-desktop" aria-label="Menú de Coordinación">{items}</nav>
    {menuSlot && createPortal(<Drawer className="mobile-nav coordination-nav-mobile" label="Menú" title="Menú" closeOnLink>
      <nav className="coordination-site-links" aria-label="Navegación del portal">
        <p className="coordination-nav-label">Portal de voluntariado</p>
        <ul>{siteNavigationLinks.map(({ href, label }) => <li key={href}>
          <Link className="nav-link" href={href}>{href === "/" ? "Convocatorias públicas" : `Inicio de ${label}`}</Link>
        </li>)}</ul>
      </nav>
      <nav className="coordination-nav" aria-label="Menú de Coordinación">
        <p className="coordination-nav-label">Coordinación</p>
        {items}
      </nav>
      <form className="coordination-menu-logout" data-navigation-session-end action={logout}>
        <button type="submit">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 5H5v14h5m4-11 4 4-4 4m-5-4h9" />
          </svg>
          Cerrar sesión
        </button>
      </form>
    </Drawer>, menuSlot)}
  </>;
}
