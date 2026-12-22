# Solicitud: turnos del taller

Los clientes del taller piden turno por teléfono y el 30% cuelga antes de ser atendido.

## Qué se pide

- El cliente reserva su turno desde la web del taller.
- El turno sin confirmar se conserva 24 horas en la agenda del cliente.
- La agenda del cliente conserva el turno sin confirmar durante 72 horas y luego lo borra.
- La recepción ve los turnos del día ordenados por hora.

## Casos de uso

- **CU1:** el cliente elige servicio, fecha y hora, y recibe la confirmación del turno en pantalla.
- **CU2:** la recepcionista abre la agenda y ve los turnos del día.
- **CU3:** el cliente cancela su turno; si faltan menos de 2 horas, la web le pide llamar al taller.

## Medida

Meta: que 60 de cada 100 turnos se pidan por la web.
