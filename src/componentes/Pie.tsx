import Link from 'next/link'
import { canalConsulta, enlaceConsulta } from '@/dominio/contacto'
import { numeroWhatsapp, URL_INSTAGRAM, USUARIO_INSTAGRAM } from '@/sitio'
import { Corazon } from './Corazon'
import estilos from './Pie.module.css'

/** Pie del sitio: logo, perfil de Instagram y consulta por el canal disponible. */
export function Pie() {
  const numero = numeroWhatsapp()
  const canal = canalConsulta(numero)
  return (
    <footer className={estilos.pie}>
      <Link className={estilos.logo} href="/">
        <Corazon className={estilos.corazon} />
        <span className={estilos.nombre}>Ceci Schaller</span>
      </Link>
      <nav aria-label="Contacto" className={estilos.enlaces}>
        <a href={URL_INSTAGRAM}>Instagram {USUARIO_INSTAGRAM}</a>
        <a href={enlaceConsulta({ numero })}>Escribime por {canal}</a>
      </nav>
    </footer>
  )
}
