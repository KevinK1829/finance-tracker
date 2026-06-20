import React from 'react'
import { Button } from './Button'
import { useModal } from '../../contexts/ModalContext'

interface Props {
  onSave: () => void
  saveLabel?: string
  onDelete?: () => void
  disabled?: boolean
}

export function ModalActions({ onSave, saveLabel = 'Save', onDelete, disabled }: Props) {
  const { closeModal } = useModal()
  return (
    <div className="flex items-center justify-end gap-2 mt-4">
      {onDelete && (
        <Button variant="danger" size="sm" onClick={onDelete} className="mr-auto">
          Delete
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={closeModal}>Cancel</Button>
      <Button variant="primary" size="sm" onClick={onSave} disabled={disabled}>{saveLabel}</Button>
    </div>
  )
}
