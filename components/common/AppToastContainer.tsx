import React from 'react';
import { Slide, ToastContainer, TypeOptions, CloseButtonProps } from 'react-toastify';
import {
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiAlertFill,
  RiInformationFill,
  RiCloseLine,
  RiLoader4Line,
} from 'react-icons/ri';

const renderToastIcon = ({
  type,
  isLoading,
}: {
  type: TypeOptions;
  isLoading?: boolean;
}) => {
  if (isLoading) {
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 shrink-0">
        <RiLoader4Line className="w-4 h-4 animate-spin" />
      </span>
    );
  }

  switch (type) {
    case 'success':
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/80 shrink-0">
          <RiCheckboxCircleFill className="w-4 h-4" />
        </span>
      );
    case 'error':
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-rose-50 text-rose-600 border border-rose-200/80 shrink-0">
          <RiErrorWarningFill className="w-4 h-4" />
        </span>
      );
    case 'warning':
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-amber-50 text-amber-600 border border-amber-200/80 shrink-0">
          <RiAlertFill className="w-4 h-4" />
        </span>
      );
    case 'info':
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-sky-50 text-sky-600 border border-sky-200/80 shrink-0">
          <RiInformationFill className="w-4 h-4" />
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 shrink-0">
          <RiInformationFill className="w-4 h-4" />
        </span>
      );
  }
};

const ToastCloseButton = ({ closeToast }: CloseButtonProps) => (
  <button
    type="button"
    onClick={closeToast}
    aria-label="Cerrar notificación"
    title="Cerrar"
    className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 self-start cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
  >
    <RiCloseLine className="w-4 h-4" />
  </button>
);

export const AppToastContainer: React.FC = () => {
  return (
    <ToastContainer
      position="top-right"
      autoClose={3500}
      newestOnTop
      closeOnClick
      pauseOnHover
      draggable
      transition={Slide}
      icon={renderToastIcon}
      closeButton={ToastCloseButton}
    />
  );
};
