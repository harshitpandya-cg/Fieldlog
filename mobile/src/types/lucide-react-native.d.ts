declare module 'lucide-react-native' {
  import React from 'react';
  import { SvgProps } from 'react-native-svg';

  export interface IconProps extends SvgProps {
    size?: number | string;
    color?: string;
    strokeWidth?: number | string;
  }

  export type Icon = React.FC<IconProps>;

  export const Shield: Icon;
  export const Lock: Icon;
  export const Mail: Icon;
  export const Fingerprint: Icon;
  export const ArrowRight: Icon;
  export const LayoutDashboard: Icon;
  export const CheckSquare: Icon;
  export const FileText: Icon;
  export const User: Icon;
  export const Clock: Icon;
  export const MapPin: Icon;
  export const AlertTriangle: Icon;
  export const AlertCircle: Icon;
  export const RefreshCw: Icon;
  export const CheckCircle2: Icon;
  export const Calendar: Icon;
  export const ShieldAlert: Icon;
  export const Wifi: Icon;
  export const WifiOff: Icon;
  export const Search: Icon;
  export const CheckCircle: Icon;
  export const Share2: Icon;
  export const Copy: Icon;
  export const AlertOctagon: Icon;
  export const MessageSquare: Icon;
  export const Phone: Icon;
  export const Users: Icon;
  export const Database: Icon;
  export const LogOut: Icon;
  export const ChevronRight: Icon;
  export const HardDrive: Icon;
  export const Info: Icon;
  export const FileCheck: Icon;
  export const Camera: Icon;
  export const XCircle: Icon;
  export const Plus: Icon;
  export const Trash2: Icon;
  export const Save: Icon;
  export const Send: Icon;
  export const RotateCcw: Icon;
  export const Check: Icon;
  export const ChevronDown: Icon;
}
