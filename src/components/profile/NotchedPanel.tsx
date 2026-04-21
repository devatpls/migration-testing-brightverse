import React from 'react';

interface NotchedPanelProps {
  variant: 'blue' | 'red';
  label: string;
  children: React.ReactNode;
  className?: string;
}

const BLUE_GRADIENT_FILL = 'paint0_blue_panel';
const BLUE_GRADIENT_STROKE = 'paint1_blue_panel';
const RED_GRADIENT_FILL = 'paint0_red_panel';
const RED_GRADIENT_STROKE = 'paint1_red_panel';

export function NotchedPanel({ variant, label, children, className = '' }: NotchedPanelProps) {
  const isBlue = variant === 'blue';
  const fillId = isBlue ? BLUE_GRADIENT_FILL : RED_GRADIENT_FILL;
  const strokeId = isBlue ? BLUE_GRADIENT_STROKE : RED_GRADIENT_STROKE;
  const accentColor = isBlue ? '#076BDD' : '#FF0000';

  return (
    <div className={`relative ${className}`} style={{ aspectRatio: '273 / 318' }}>
      {/* SVG background */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 273 318"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M78.8203 0.5C80.7741 0.5 82.5818 1.53626 83.5684 3.22266L97.0498 26.2725C97.8569 27.652 99.3353 28.4998 100.934 28.5H172.759C174.366 28.4999 175.851 27.6421 176.655 26.25L189.934 3.25C190.916 1.54823 192.732 0.5 194.697 0.5H267C270.038 0.5 272.5 2.96243 272.5 6V312C272.5 315.038 270.038 317.5 267 317.5H6C2.96244 317.5 0.499996 315.038 0.5 312V6C0.500004 2.96259 2.96265 0.500247 6 0.5H78.8203ZM176.511 2C180.745 2.00004 183.39 6.58335 181.273 10.25L174.635 21.75C173.652 23.4516 171.837 24.4999 169.872 24.5H103.803C101.849 24.5 100.041 23.4629 99.0547 21.7764L92.3281 10.2764C90.1841 6.60986 92.8287 2 97.0762 2H176.511Z"
          fill="black"
          fillOpacity="0.1"
        />
        <path
          d="M78.8203 0.5C80.7741 0.5 82.5818 1.53626 83.5684 3.22266L97.0498 26.2725C97.8569 27.652 99.3353 28.4998 100.934 28.5H172.759C174.366 28.4999 175.851 27.6421 176.655 26.25L189.934 3.25C190.916 1.54823 192.732 0.5 194.697 0.5H267C270.038 0.5 272.5 2.96243 272.5 6V312C272.5 315.038 270.038 317.5 267 317.5H6C2.96244 317.5 0.499996 315.038 0.5 312V6C0.500004 2.96259 2.96265 0.500247 6 0.5H78.8203ZM176.511 2C180.745 2.00004 183.39 6.58335 181.273 10.25L174.635 21.75C173.652 23.4516 171.837 24.4999 169.872 24.5H103.803C101.849 24.5 100.041 23.4629 99.0547 21.7764L92.3281 10.2764C90.1841 6.60986 92.8287 2 97.0762 2H176.511Z"
          fill={`url(#${fillId})`}
          fillOpacity="0.2"
        />
        <path
          d="M78.8203 0.5C80.7741 0.5 82.5818 1.53626 83.5684 3.22266L97.0498 26.2725C97.8569 27.652 99.3353 28.4998 100.934 28.5H172.759C174.366 28.4999 175.851 27.6421 176.655 26.25L189.934 3.25C190.916 1.54823 192.732 0.5 194.697 0.5H267C270.038 0.5 272.5 2.96243 272.5 6V312C272.5 315.038 270.038 317.5 267 317.5H6C2.96244 317.5 0.499996 315.038 0.5 312V6C0.500004 2.96259 2.96265 0.500247 6 0.5H78.8203ZM176.511 2C180.745 2.00004 183.39 6.58335 181.273 10.25L174.635 21.75C173.652 23.4516 171.837 24.4999 169.872 24.5H103.803C101.849 24.5 100.041 23.4629 99.0547 21.7764L92.3281 10.2764C90.1841 6.60986 92.8287 2 97.0762 2H176.511Z"
          stroke={`url(#${strokeId})`}
        />
        <defs>
          <linearGradient id={fillId} x1="136.5" y1="317" x2="136.5" y2="1" gradientUnits="userSpaceOnUse">
            <stop />
            <stop offset="1" stopColor={accentColor} />
          </linearGradient>
          <linearGradient id={strokeId} x1="136.5" y1="246" x2="136.5" y2="1" gradientUnits="userSpaceOnUse">
            <stop stopColor="#484848" />
            <stop offset="1" stopColor={accentColor} />
          </linearGradient>
        </defs>
      </svg>

      {/* Label inside the notch */}
      <span className="absolute top-[6px] left-1/2 -translate-x-1/2 font-body font-medium text-[10px] leading-[13px] text-white z-10 whitespace-nowrap">
        {label}
      </span>

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center px-6 pt-[41px] pb-5">
        {children}
      </div>
    </div>
  );
}
