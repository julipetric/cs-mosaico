import type { Metadata } from 'next'
import { BotonConsulta } from '@/componentes/BotonConsulta'
import { Corazon } from '@/componentes/Corazon'
import { EnlaceBoton } from '@/componentes/EnlaceBoton'
import estilos from './not-found.module.css'

export const metadata: Metadata = {
  title: 'No encontré esa página',
}

export default function NoEncontrada() {
  return (
    <section className={estilos.campo} aria-labelledby="titulo-no-encontrada">
      <div className={estilos.cuerpo}>
        <div className={estilos.texto}>
          <h1 id="titulo-no-encontrada">No encontré lo que buscabas</h1>
          <p>
            Puede que esa obra ya no esté en la página o que el enlace tenga un error. Mirá todo lo
            que hice y seguro encontrás algo.
          </p>
          <div className={estilos.salidas}>
            <EnlaceBoton href="/obras">Ver las obras</EnlaceBoton>
            <BotonConsulta />
          </div>
        </div>
        <Corazon className={estilos.corazon} incompleto />
      </div>
    </section>
  )
}
