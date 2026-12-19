import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Trash2 } from 'lucide-react';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { EntityType, EntityTypeSchema, SchemaFieldDefinition } from '@/shared/api/types';
import { notify } from '@/shared/stores/ui.store';
import { Button, Input, Modal, Select } from '@/shared/ui';
import { entitiesApi } from './entities.api';
import { ALL_ENTITY_TYPES, ENTITY_TYPE_LABELS } from './entities.constants';

interface EntitySchemasModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  worldId: string;
  schemas: EntityTypeSchema[];
  defaultType?: EntityType;
}

const FIELD_TYPES: Array<{ value: SchemaFieldDefinition['type']; label: string }> = [
  { value: 'string', label: 'Texto curto' },
  { value: 'text', label: 'Texto longo' },
  { value: 'number', label: 'Número' },
  { value: 'boolean', label: 'Sim / Não' },
  { value: 'select', label: 'Lista de opções' },
];

export function EntitySchemasModal({
  open,
  onOpenChange,
  projectId,
  worldId,
  schemas,
  defaultType = 'CHARACTER',
}: EntitySchemasModalProps) {
  const queryClient = useQueryClient();
  const [selectedType, setSelectedType] = useState<EntityType>(defaultType);
  const [fields, setFields] = useState<SchemaFieldDefinition[]>([]);

  useEffect(() => {
    if (!open) return;
    const found = schemas.find((s) => s.entityType === selectedType);
    setFields(found ? found.fieldsSchema.map((f) => ({ ...f })) : []);
  }, [open, selectedType, schemas]);

  const upsertMutation = useMutation({
    mutationFn: () =>
      entitiesApi.upsertSchema(projectId, worldId, {
        entityType: selectedType,
        fieldsSchema: fields.filter((f) => f.key.trim() && f.label.trim()),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.entitySchemas(projectId, worldId) });
      notify({
        variant: 'success',
        title: `Template de ${ENTITY_TYPE_LABELS[selectedType]} salvo.`,
      });
      onOpenChange(false);
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao salvar template',
        description: err instanceof ApiError ? err.message : 'Verifique os campos informados.',
      });
    },
  });

  const addField = () => {
    setFields((prev) => [
      ...prev,
      { key: `campo_${prev.length + 1}`, label: '', type: 'string', required: false },
    ]);
  };

  const updateField = (idx: number, patch: Partial<SchemaFieldDefinition>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Templates de Atributos Customizados"
      description="Defina os campos estruturados que aparecem nas fichas de cada tipo de entidade."
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            loading={upsertMutation.isPending}
            onClick={() => upsertMutation.mutate()}
            leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
          >
            Salvar Template
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Select
          label="Tipo de Entidade"
          value={selectedType}
          onValueChange={(v) => setSelectedType(v as EntityType)}
          options={ALL_ENTITY_TYPES.map((t) => ({ value: t, label: ENTITY_TYPE_LABELS[t] }))}
        />

        <div className="flex items-center justify-between pt-2">
          <p className="section-label text-xs">Campos ({fields.length})</p>
          <Button
            variant="outline"
            size="sm"
            onClick={addField}
            leftIcon={<Plus className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Adicionar Campo
          </Button>
        </div>

        {fields.length === 0 ? (
          <p className="text-sm text-ink-secondary p-4 border border-dashed border-line text-center">
            Nenhum atributo customizado definido para este tipo. Clique em "Adicionar Campo".
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {fields.map((field, idx) => (
              <div
                key={idx}
                className="p-3 border border-line-subtle bg-surface grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
              >
                <div className="sm:col-span-3">
                  <Input
                    label="Chave"
                    value={field.key}
                    onChange={(e) => updateField(idx, { key: e.target.value })}
                    placeholder="ex.: raca"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    label="Rótulo"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    placeholder="ex.: Raça"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Select
                    label="Tipo"
                    value={field.type}
                    onValueChange={(v) =>
                      updateField(idx, { type: v as SchemaFieldDefinition['type'] })
                    }
                    options={FIELD_TYPES}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remover campo ${idx + 1}`}
                    onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4 text-status-danger" strokeWidth={1.75} />
                  </Button>
                </div>
                {field.type === 'select' && (
                  <div className="sm:col-span-12">
                    <Input
                      label="Opções (separadas por vírgula)"
                      value={(field.options ?? []).join(', ')}
                      onChange={(e) =>
                        updateField(idx, {
                          options: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Elfo, Anão, Humano, Draconato"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
