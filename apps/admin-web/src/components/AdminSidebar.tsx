'use client';

import { groupAdminNavigation, type AdminNavigationItem } from '../lib/admin-navigation';
import { NavIcon } from './NavIcon';

interface AdminSidebarProps {
  items: AdminNavigationItem[];
  deferredItems: AdminNavigationItem[];
  activeId: string;
  open: boolean;
  inertClosed: boolean;
  onNavigate: (id: string) => void;
  onClose: () => void;
}

export function AdminSidebar({
  items,
  deferredItems,
  activeId,
  open,
  inertClosed,
  onNavigate,
  onClose,
}: AdminSidebarProps) {
  const groups = groupAdminNavigation(items);

  return (
    <aside
      id="admin-sidebar"
      className={open ? 'sk-sidebar sk-sidebar-open' : 'sk-sidebar'}
      aria-label="Admin"
      inert={inertClosed ? true : undefined}
    >
      <div className="sk-sidebar-brand">
        <div className="sk-brand-lockup">
          <span className="sk-brand-mark" aria-hidden="true">
            SK
          </span>
          <div>
            <strong>SabKuch</strong>
            <p>Admin portal</p>
          </div>
        </div>
        <button type="button" className="sk-sidebar-close" onClick={onClose}>
          Close navigation
        </button>
      </div>
      <nav aria-label="Primary">
        {groups.map((group) => (
          <div key={group.group} className="sk-nav-group">
            <p className="sk-nav-group-label">{group.group}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.id === activeId ? 'page' : undefined}
                    onClick={() => onNavigate(item.id)}
                  >
                    <NavIcon name={item.id} />
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {deferredItems.length > 0 ? (
        <div className="sk-sidebar-deferred">
          <p>Permission mapping pending</p>
          <ul>
            {deferredItems.map((item) => (
              <li key={item.id}>
                <span className="sk-nav-disabled" aria-disabled="true">
                  <NavIcon name={item.id} />
                  <span>{item.label}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  );
}
