import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { AdminShell } from '../components/AdminShell';
import { visibleAdminNavigation } from '../lib/admin-navigation';
import { assertBrowserUsesAdminBff, isPrivateAdminApiUrl } from '../lib/bff-boundary';

describe('admin layout shell', () => {
  it('renders the responsive shell with canonical permitted navigation', () => {
    render(<AdminShell />);
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Buyers' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
    expect(
      screen.getByText('DEVELOPMENT FIXTURE — not production authentication'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/GMV|Net profit|fake/i)).not.toBeInTheDocument();
  });

  it('hides navigation items the presentation fixture does not grant', () => {
    render(<AdminShell grantedPermissions={['admin.dashboard.read']} />);
    expect(screen.getByRole('button', { name: 'Overview' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Finance' })).not.toBeInTheDocument();
    expect(visibleAdminNavigation(['admin.dashboard.read']).map((item) => item.id)).toEqual([
      'overview',
    ]);
  });

  it('opens and closes the sidebar with keyboard-accessible controls', () => {
    render(<AdminShell />);
    const toggle = screen.getByRole('button', { name: 'Show navigation' });
    toggle.focus();
    expect(toggle).toHaveFocus();
    fireEvent.keyDown(toggle, { key: 'Enter' });
    fireEvent.keyDown(toggle, { key: ' ' });
    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Hide navigation' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: 'Show navigation' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('changes the page title when a permitted navigation item is selected', () => {
    render(<AdminShell />);
    fireEvent.click(screen.getByRole('button', { name: 'Buyers' }));
    expect(screen.getByRole('heading', { name: 'Buyers' })).toBeInTheDocument();
  });

  it('moves skip-link focus to the main landmark', () => {
    render(<AdminShell />);
    const skip = screen.getByRole('link', { name: 'Skip to content' });
    expect(skip).toHaveAttribute('href', '#admin-main');
    fireEvent.click(skip);
    expect(document.getElementById('admin-main')).toHaveFocus();
  });

  it('rejects browser calls to private Admin APIs', () => {
    expect(isPrivateAdminApiUrl('http://localhost:3000/api/v1/admin/navigation')).toBe(true);
    expect(() => assertBrowserUsesAdminBff('/api/v1/admin/me')).toThrow(
      'Browser components must not call private Admin APIs directly.',
    );
    expect(() => assertBrowserUsesAdminBff('/bff/navigation')).not.toThrow();
  });
});
