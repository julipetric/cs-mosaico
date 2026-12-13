import { Suspense } from 'react'
import { saltarSiHaySesion } from '../guardia'
import { FormularioIngreso } from '../componentes/FormularioIngreso'

async function SinSesion() {
  await saltarSiHaySesion()
  return <FormularioIngreso />
}

export default function Ingresar() {
  return (
    <Suspense fallback={null}>
      <SinSesion />
    </Suspense>
  )
}
