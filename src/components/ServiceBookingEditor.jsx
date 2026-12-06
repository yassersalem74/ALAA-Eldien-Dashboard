import { useCallback, useState } from 'react'
import useApiData from '../hooks/useApiData'
import { ServiceField, ServiceMutation, ServiceResourceError } from './ServiceControls'

function ScheduleFields({ api, serviceId, initialDate }) {
  const [date, setDate] = useState(initialDate?.slice(0, 10) ?? '')
  const [selection, setSelection] = useState('')
  const load = useCallback(signal => api.getAvailability(serviceId, date, { signal }), [api, serviceId, date])
  const availability = useApiData(load, Boolean(serviceId && date))
  const slot = availability.data?.[selection === '' ? -1 : Number(selection)]
  return (
    <>
      <ServiceField label="Date"><input type="date" className="field" name="date" required value={date} onChange={event => {
        setDate(event.target.value)
        setSelection('')
      }} /></ServiceField>
      {serviceId ? (
        <>
          <ServiceField label="Available time slots">
            <select className="field" value={selection} required onChange={event => setSelection(event.target.value)}>
              <option value="">{availability.data?.length === 0 ? 'No slots on this date' : 'Choose a time slot'}</option>
              {availability.data?.map(({ from, to }, index) => <option key={`${from}-${to}-${index}`} value={index}>{from} – {to}</option>)}
            </select>
          </ServiceField>
          <ServiceResourceError resource={availability} />
          <input type="hidden" name="from" value={slot?.from ?? ''} />
          <input type="hidden" name="to" value={slot?.to ?? ''} />
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <ServiceField label="From"><input type="time" className="field" name="from" required /></ServiceField>
          <ServiceField label="To"><input type="time" className="field" name="to" required /></ServiceField>
        </div>
      )}
    </>
  )
}

export default function ServiceBookingEditor({ api, booking, onClose, onSaved }) {
  async function submit(data) {
    const { date, from, to } = Object.fromEntries(data)
    if (!from || !to) throw new Error('Choose a time slot or enter the booking times.')
    if (!booking.serviceId && from >= to) throw new Error('Enter an end time after the start time.')
    await api.reschedule(booking.id, { date, from, to, concurrencyStamp: booking.concurrencyStamp ?? null })
    onSaved('Appointment rescheduled.')
  }

  return (
    <ServiceMutation title="Reschedule appointment" action="Reschedule appointment" onClose={onClose} onSubmit={submit}>
      <ScheduleFields api={api} serviceId={booking.serviceId} initialDate={booking.date} />
    </ServiceMutation>
  )
}
