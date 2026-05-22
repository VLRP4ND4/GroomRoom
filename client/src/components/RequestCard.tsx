import type { GroomRequest } from '../types';
import { Button } from './Button';

interface Props {
  request: GroomRequest;
  onRemove?: (id: number) => void;
}

export function RequestCard({ request, onRemove }: Props) {
  const canRemove = request.status === 'Новая' && Boolean(onRemove);
  return (
    <article className="request-card fade-in">
      {(request.resultPhoto || request.photo) && (
        <img className="test-t-photo request-image" src={request.resultPhoto || request.photo} alt={request.petName} />
      )}
      <div>
        <h3 className="test-t-name">{request.petName}</h3>
        <p className="test-t-status badge">{request.status}</p>
        {canRemove && <Button variant="danger" className="test-b-remove" onClick={() => onRemove?.(request.id)}>Удалить</Button>}
      </div>
    </article>
  );
}
