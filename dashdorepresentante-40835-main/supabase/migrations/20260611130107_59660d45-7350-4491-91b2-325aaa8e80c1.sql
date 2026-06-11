DO $$ BEGIN CREATE TYPE public.app_role AS ENUM ('diretoria'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;

CREATE TABLE public.pedido_eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES public.pedidos_nuvem(id) ON DELETE CASCADE,
  etapa_anterior TEXT,
  etapa_nova TEXT NOT NULL,
  responsavel TEXT,
  origem TEXT NOT NULL DEFAULT 'sistema',
  detalhes JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.pedido_eventos TO authenticated;
GRANT ALL ON public.pedido_eventos TO service_role;
ALTER TABLE public.pedido_eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Diretoria can view order events" ON public.pedido_eventos FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'diretoria'));
CREATE INDEX pedido_eventos_pedido_created_idx ON public.pedido_eventos (pedido_id, created_at);

ALTER TABLE public.pedidos_nuvem ADD COLUMN caminhao_id UUID REFERENCES public.caminhao_nuvem(id) ON DELETE SET NULL;
CREATE INDEX pedidos_nuvem_caminhao_idx ON public.pedidos_nuvem (caminhao_id);

CREATE OR REPLACE FUNCTION public.registrar_evento_pedido()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_responsavel TEXT;
  v_origem TEXT;
BEGIN
  IF NEW.status_transacao IS DISTINCT FROM OLD.status_transacao THEN
    v_responsavel := COALESCE(
      CASE WHEN NEW.entregue_em IS DISTINCT FROM OLD.entregue_em THEN NEW.entregue_por END,
      CASE WHEN NEW.coletado_em IS DISTINCT FROM OLD.coletado_em THEN NEW.coletado_por END,
      CASE WHEN NEW.programado_em IS DISTINCT FROM OLD.programado_em THEN NEW.programado_por END,
      CASE WHEN NEW.notificado_faturamento_em IS DISTINCT FROM OLD.notificado_faturamento_em THEN NEW.notificado_faturamento_por END,
      'Sistema'
    );
    v_origem := CASE
      WHEN v_responsavel ILIKE '%motorista%' THEN 'motorista'
      WHEN v_responsavel ILIKE '%logistica%' THEN 'logistica'
      WHEN v_responsavel ILIKE '%compras%' THEN 'compras'
      WHEN v_responsavel ILIKE '%faturamento%' THEN 'faturamento'
      ELSE 'sistema'
    END;
    INSERT INTO public.pedido_eventos (pedido_id, etapa_anterior, etapa_nova, responsavel, origem)
    VALUES (NEW.id, OLD.status_transacao, NEW.status_transacao, v_responsavel, v_origem);
  END IF;

  IF NEW.status_transacao IN ('ETAPA5_MOTORISTA_COLETOU_FABRICA', 'MERCADORIA_COLETADA', 'EM_ROTA', 'ENTREGUE')
     AND NEW.status_logistica IS DISTINCT FROM 'COLETADO' THEN
    NEW.status_logistica := 'COLETADO';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER registrar_evento_e_sincronizar_pedido
BEFORE UPDATE ON public.pedidos_nuvem
FOR EACH ROW EXECUTE FUNCTION public.registrar_evento_pedido();

INSERT INTO public.pedido_eventos (pedido_id, etapa_anterior, etapa_nova, responsavel, origem, created_at)
SELECT id, NULL, status_transacao, COALESCE(entregue_por, coletado_por, programado_por, notificado_faturamento_por, 'Histórico importado'), 'historico', created_at
FROM public.pedidos_nuvem
WHERE NOT EXISTS (SELECT 1 FROM public.pedido_eventos e WHERE e.pedido_id = pedidos_nuvem.id);