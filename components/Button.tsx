import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  isLoading, 
  className = '',
  disabled,
  ...props 
}) => {
  const baseStyles = "inline-flex items-center justify-center font-bold tracking-wide transition-all duration-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#1A1A2E] disabled:opacity-50 disabled:cursor-not-allowed";
  
  const variants = {
    primary: "bg-cine-red hover:bg-red-500 text-white shadow-lg shadow-red-900/20",
    secondary: "bg-cine-teal hover:bg-teal-400 text-cine-dark shadow-lg shadow-teal-900/20",
    outline: "border-2 border-cine-card hover:border-cine-red text-white bg-transparent",
    ghost: "bg-transparent hover:bg-cine-card text-cine-text-secondary hover:text-white"
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg"
  };

  return (
    <button 
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={isLoading || disabled}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <i className="fas fa-circle-notch fa-spin"></i> Processing...
        </span>
      ) : children}
    </button>
  );
};