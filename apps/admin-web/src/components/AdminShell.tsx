'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  deferredAdminNavigation,
  visibleAdminNavigation,
  type AdminNavigationItem,
} from '../lib/admin-navigation';
import {
  DEVELOPMENT_ADMIN_FIXTURE_MARKER,
  DEVELOPMENT_ADMIN_NAV_FIXTURE,
} from '../lib/dev-admin-fixture';
import { AdminSidebar } from './AdminSidebar';
import { Breadcrumbs } from './Breadcrumbs';
import { EmptyState } from './EmptyState';
import { PageHeader } from './PageHeader';

interface AdminShellProps {
  grantedPermissions?: readonly string[];
  children?: ReactNode;
}

export function AdminShell({
  grantedPermissions = DEVELOPMENT_ADMIN_NAV_FIXTURE.grantedPermissions,
  children,
}: AdminShellProps) {
  const items = useMemo(() => visibleAdminNavigation(grantedPermissions), [grantedPermissions]);
  const deferredItems = useMemo(() => deferredAdminNavigation(), []);
  const [activeId, setActiveId] = useState(items[0]?.id ?? 'overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const activeItem = items.find((item) => item.id === activeId) ?? items[0];

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(max-width: 1023px)');
    const update = () => setDrawerMode(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && sidebarOpen) {
        setSidebarOpen(false);
        toggleRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  useEffect(() => {
    if (sidebarOpen) {
      document.querySelector<HTMLButtonElement>('.sk-sidebar-close')?.focus();
    }
  }, [sidebarOpen]);

  function closeSidebar() {
    setSidebarOpen(false);
    if (drawerMode) {
      toggleRef.current?.focus();
    }
  }

  return (
    <div className="sk-admin-shell">
      <a
        className="skip-link"
        href="#admin-main"
        onClick={() => {
          document.getElementById('admin-main')?.focus();
        }}
      >
        Skip to content
      </a>
      <AdminSidebar
        items={items}
        deferredItems={deferredItems}
        activeId={activeItem?.id ?? ''}
        open={sidebarOpen}
        inertClosed={drawerMode && !sidebarOpen}
        onNavigate={(id) => {
          setActiveId(id);
          closeSidebar();
        }}
        onClose={closeSidebar}
      />
      {sidebarOpen ? (
        <div className="sk-sidebar-backdrop" onClick={closeSidebar} aria-hidden="true" />
      ) : null}
      <div className="sk-admin-main-column">
        <header className="sk-admin-header">
          <button
            ref={toggleRef}
            type="button"
            className="sk-sidebar-toggle"
            aria-controls="admin-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? 'Hide navigation' : 'Show navigation'}
          </button>
          <div className="sk-header-context">
            <Breadcrumbs
              items={[{ label: 'Admin', href: '/' }, { label: activeItem?.label ?? 'Overview' }]}
            />
            <PageHeader
              title={activeItem?.label ?? 'Overview'}
              description="This layout shell does not load operational dashboards or business modules."
            />
          </div>
          <div className="sk-header-account">
            <p className="sk-fixture-banner">{DEVELOPMENT_ADMIN_FIXTURE_MARKER}</p>
            <p className="sk-fixture-note">{DEVELOPMENT_ADMIN_NAV_FIXTURE.note}</p>
            <p className="sk-account-chip">{DEVELOPMENT_ADMIN_NAV_FIXTURE.displayName}</p>
            <p className="sk-hindi-sample">थोक खरीद — Hindi shaping sample</p>
          </div>
        </header>
        <main id="admin-main" className="sk-admin-main" tabIndex={-1}>
          {children ?? (
            <EmptyState
              heading="Module not available in this milestone"
              description="Admin business pages will be connected after their backend contracts and permissions are implemented."
            />
          )}
        </main>
      </div>
    </div>
  );
}

export function permissionAwareItems(grantedPermissions: readonly string[]): AdminNavigationItem[] {
  return visibleAdminNavigation(grantedPermissions);
}
