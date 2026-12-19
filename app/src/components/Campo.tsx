import type { InputHTMLAttributes } from 'react'

export function Campo({ etiqueta, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; id: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-stone-700">
        {etiqueta}
      </label>
      <input
        id={id}
        className="rounded-lg border border-stone-300 bg-white px-3 py-3 text-base outline-none focus:border-lime-700 focus:ring-2 focus:ring-lime-700/20"
        {...props}
      />
    </div>
  )
}

export function Boton({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`rounded-lg bg-lime-800 px-4 py-3 text-base font-semibold text-white hover:bg-lime-900 disabled:opacity-60 ${className}`}
      {...props}
    />
  )
}

export function Aviso({ tipo = 'error', children }: { tipo?: 'error' | 'ok'; children: React.ReactNode }) {
  const color = tipo === 'error' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-lime-50 text-lime-900 border-lime-200'
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${color}`}>
      {children}
    </p>
  )
}
