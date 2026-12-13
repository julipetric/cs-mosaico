import { redirect } from 'next/navigation'
import { haySesion } from '@/sesion/exigir'

/**
 * Cada página privada la llama por su cuenta: una página puede renderizarse sin pasar por
 * el layout que la contiene, así que la comprobación del layout no la protege.
 */
export async function exigirIngreso(): Promise<void> {
  if (!(await haySesion())) redirect('/panel/ingresar')
}

/** Quien ya tiene sesión no vuelve a ver el ingreso. El destino es siempre el panel. */
export async function saltarSiHaySesion(): Promise<void> {
  if (await haySesion()) redirect('/panel')
}
