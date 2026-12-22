import type { Metadata } from 'next'
import Link from 'next/link'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { Corazon } from '@/componentes/Corazon'
import estilos from './not-found.module.css'

export const metadata: Metadata = {
  title: 'No encontré esa página',
}

export default function NoEncontrada() {
  return (
    <section className={estilos.cuerpo} aria-labelledby="titulo-no-encontrada">
      <div className={estilos.texto}>
        <h1 id="titulo-no-encontrada">No encontré lo que buscabas</h1>
        <p>
          Puede que esa obra ya no esté en la página o que el enlace tenga un error. Mirá todo lo
          que hice y seguro encontrás algo.
        </p>
        <div className={estilos.salidas}>
          <Link className={estilos.boton} href="/obras">
            Ver las obras
          </Link>
          <BotonConsulta variante="secundaria" />
        </div>
      </div>
      <Corazon className={estilos.corazon} incompleto />
    </section>
  )
}
