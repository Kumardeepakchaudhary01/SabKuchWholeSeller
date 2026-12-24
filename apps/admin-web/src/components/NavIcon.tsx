interface NavIconProps {
  name: string;
}

export function NavIcon({ name }: NavIconProps) {
  return (
    <svg
      className="sk-nav-icon"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      {iconPath(name)}
    </svg>
  );
}

function iconPath(name: string) {
  switch (name) {
    case 'overview':
      return <path d="M4 13h7V4H4v9Zm9 7h7V4h-7v16ZM4 20h7v-5H4v5Z" fill="currentColor" />;
    case 'buyers':
      return (
        <path
          d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4 0-7 2-7 4.5V20h14v-1.5C19 16 16 14 12 14Z"
          fill="currentColor"
        />
      );
    case 'sellers-verification':
      return (
        <path d="M4 20V9l8-5 8 5v11h-5v-6H9v6H4Zm8-9.2L8.5 13h7L12 10.8Z" fill="currentColor" />
      );
    case 'products-catalogue':
      return (
        <path d="M5 5h6v6H5V5Zm8 0h6v6h-6V5ZM5 13h6v6H5v-6Zm8 0h6v6h-6v-6Z" fill="currentColor" />
      );
    case 'orders-fulfilment':
      return <path d="M4 7h16v3H4V7Zm2 5h12v8H6v-8Zm3 2v4h6v-4H9Z" fill="currentColor" />;
    case 'finance':
      return (
        <path
          d="M12 3 4 7v2h16V7l-8-4Zm-6 8h3v7H6v-7Zm5 0h3v7h-3v-7Zm5 0h3v7h-3v-7ZM4 20h16v1H4v-1Z"
          fill="currentColor"
        />
      );
    case 'calls-support':
      return (
        <path
          d="M7 4h3l1 4-2 1a12 12 0 0 0 6 6l1-2 4 1v3a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-2Z"
          fill="currentColor"
        />
      );
    case 'reports-analytics':
      return <path d="M5 19V9h3v10H5Zm5 0V5h3v14h-3Zm5 0v-7h3v7h-3Z" fill="currentColor" />;
    case 'risk-access-settings':
      return (
        <path
          d="M12 3 5 6v5c0 4.4 2.8 8.4 7 9.5 4.2-1.1 7-5.1 7-9.5V6l-7-3Zm0 5a2 2 0 0 1 1 3.7V15h-2v-3.3A2 2 0 0 1 12 8Z"
          fill="currentColor"
        />
      );
    default:
      return <circle cx="12" cy="12" r="4" fill="currentColor" />;
  }
}
