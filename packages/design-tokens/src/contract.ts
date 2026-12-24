import contractJson from './design-tokens.json';

export interface DesignTokenContract {
  $schema: string;
  name: string;
  version: string;
  color: {
    brand: { '950': string; '900': string; '800': string };
    action: { '600': string; '700': string };
    accent: { lime: string; yellow: string };
    surface: { canvas: string; default: string; subtle: string };
    text: { primary: string; secondary: string; muted: string };
    border: { default: string; focus: string };
    status: { success: string; warning: string; danger: string; info: string };
  };
  spacingPx: number[];
  radiusPx: { control: number; card: number; sheet: number };
  typography: {
    family: string;
    fallback: string;
    devanagariFallback: string;
    mobileBodySp: number;
    webBodyPx: number;
  };
}

export const designTokenContract = contractJson as DesignTokenContract;
