import Link from 'next/link'
import { canalConsulta, enlaceConsulta } from '@/dominio/contacto'
import { numeroWhatsapp, URL_INSTAGRAM, USUARIO_INSTAGRAM } from '@/sitio'
import { Corazon } from './Corazon'
import { IconoCanal } from './IconoCanal'
import { EnlacesPrincipales } from './NavPrincipal'
import estilos from './Pie.module.css'

/** Pie del sitio: la firma de Ceci con su corazón, los accesos a las secciones y el contacto. */
export function Pie() {
  const numero = numeroWhatsapp()
  const canal = canalConsulta(numero)
  return (
    <footer className={estilos.pie}>
      <Link className={estilos.logo} href="/">
        <Corazon className={estilos.corazon} />
        <span className={estilos.nombre}>Ceci Schaller</span>
      </Link>
      <nav aria-label="Secciones" className={`${estilos.enlaces} ${estilos.secciones}`}>
        <EnlacesPrincipales />
      </nav>
      <nav aria-label="Contacto" className={estilos.enlaces}>
        <a href={enlaceConsulta({ numero })}>
          <IconoCanal canal={canal} />
          Escribime por {canal}
        </a>
        <a href={URL_INSTAGRAM}>
          <IconoCanal canal="Instagram" />
          {USUARIO_INSTAGRAM}
        </a>
      </nav>
    </footer>
  )
}
