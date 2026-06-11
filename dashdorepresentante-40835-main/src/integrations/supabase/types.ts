export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      access_logs: {
        Row: {
          created_at: string
          device_info: string | null
          id: string
          timestamp: string
          user_name: string
        }
        Insert: {
          created_at?: string
          device_info?: string | null
          id?: string
          timestamp?: string
          user_name: string
        }
        Update: {
          created_at?: string
          device_info?: string | null
          id?: string
          timestamp?: string
          user_name?: string
        }
        Relationships: []
      }
      avisos_equipe: {
        Row: {
          created_at: string
          id: string
          mensagem: string
          status_ativo: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          mensagem: string
          status_ativo?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          mensagem?: string
          status_ativo?: boolean
        }
        Relationships: []
      }
      caminhao_nuvem: {
        Row: {
          capacidade_total: number
          created_at: string
          cubagem_usada: number
          id: string
          status: string
          vendedores_confirmados: Json
        }
        Insert: {
          capacidade_total?: number
          created_at?: string
          cubagem_usada?: number
          id?: string
          status?: string
          vendedores_confirmados?: Json
        }
        Update: {
          capacidade_total?: number
          created_at?: string
          cubagem_usada?: number
          id?: string
          status?: string
          vendedores_confirmados?: Json
        }
        Relationships: []
      }
      clientes_nuvem: {
        Row: {
          cnpj: string | null
          created_at: string
          endereco: string | null
          id: string
          nome_fantasia: string | null
          razao_social: string
        }
        Insert: {
          cnpj?: string | null
          created_at?: string
          endereco?: string | null
          id?: string
          nome_fantasia?: string | null
          razao_social: string
        }
        Update: {
          cnpj?: string | null
          created_at?: string
          endereco?: string | null
          id?: string
          nome_fantasia?: string | null
          razao_social?: string
        }
        Relationships: []
      }
      custos_update_log: {
        Row: {
          created_at: string
          id: string
          nao_encontrados: Json
          total_atualizados: number
          total_lidos: number
          total_nao_encontrados: number
          usuario: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          nao_encontrados?: Json
          total_atualizados?: number
          total_lidos?: number
          total_nao_encontrados?: number
          usuario?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          nao_encontrados?: Json
          total_atualizados?: number
          total_lidos?: number
          total_nao_encontrados?: number
          usuario?: string | null
        }
        Relationships: []
      }
      demonstrativos: {
        Row: {
          adiantamentos: number
          clientes_inadimplencia: number
          comissao: number
          competencia: string
          created_at: string
          emprestimos: number
          estornos: number
          fechado_em: string | null
          fechado_por: string | null
          gordura_negativa: number
          id: string
          imagem_devolucoes_url: string | null
          imagem_url: string | null
          meta: number
          obs_devolucoes: string | null
          observacoes: string | null
          outros_creditos: number
          premiacao_semana1: number
          premiacao_semana2: number
          premiacao_semana3: number
          premiacao_semana4: number
          status: string
          updated_at: string
          vales: number
          vendedor_nome: string
        }
        Insert: {
          adiantamentos?: number
          clientes_inadimplencia?: number
          comissao?: number
          competencia: string
          created_at?: string
          emprestimos?: number
          estornos?: number
          fechado_em?: string | null
          fechado_por?: string | null
          gordura_negativa?: number
          id?: string
          imagem_devolucoes_url?: string | null
          imagem_url?: string | null
          meta?: number
          obs_devolucoes?: string | null
          observacoes?: string | null
          outros_creditos?: number
          premiacao_semana1?: number
          premiacao_semana2?: number
          premiacao_semana3?: number
          premiacao_semana4?: number
          status?: string
          updated_at?: string
          vales?: number
          vendedor_nome: string
        }
        Update: {
          adiantamentos?: number
          clientes_inadimplencia?: number
          comissao?: number
          competencia?: string
          created_at?: string
          emprestimos?: number
          estornos?: number
          fechado_em?: string | null
          fechado_por?: string | null
          gordura_negativa?: number
          id?: string
          imagem_devolucoes_url?: string | null
          imagem_url?: string | null
          meta?: number
          obs_devolucoes?: string | null
          observacoes?: string | null
          outros_creditos?: number
          premiacao_semana1?: number
          premiacao_semana2?: number
          premiacao_semana3?: number
          premiacao_semana4?: number
          status?: string
          updated_at?: string
          vales?: number
          vendedor_nome?: string
        }
        Relationships: []
      }
      itens_pedido_nuvem: {
        Row: {
          created_at: string
          cubagem_item: number | null
          id: string
          nome_tabela: string | null
          pedido_id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          subtotal: number
          tabela_preco_id: string | null
        }
        Insert: {
          created_at?: string
          cubagem_item?: number | null
          id?: string
          nome_tabela?: string | null
          pedido_id: string
          preco_unitario?: number
          produto_id: string
          quantidade?: number
          subtotal?: number
          tabela_preco_id?: string | null
        }
        Update: {
          created_at?: string
          cubagem_item?: number | null
          id?: string
          nome_tabela?: string | null
          pedido_id?: string
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          subtotal?: number
          tabela_preco_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "itens_pedido_nuvem_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos_nuvem"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_pedido_nuvem_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_nuvem"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_pedido_nuvem_tabela_preco_id_fkey"
            columns: ["tabela_preco_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_eventos: {
        Row: {
          created_at: string
          detalhes: Json
          etapa_anterior: string | null
          etapa_nova: string
          id: string
          origem: string
          pedido_id: string
          responsavel: string | null
        }
        Insert: {
          created_at?: string
          detalhes?: Json
          etapa_anterior?: string | null
          etapa_nova: string
          id?: string
          origem?: string
          pedido_id: string
          responsavel?: string | null
        }
        Update: {
          created_at?: string
          detalhes?: Json
          etapa_anterior?: string | null
          etapa_nova?: string
          id?: string
          origem?: string
          pedido_id?: string
          responsavel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedido_eventos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos_nuvem"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_nuvem: {
        Row: {
          caminhao_id: string | null
          cliente_id: string
          codigo_carreta: string | null
          coletado_em: string | null
          coletado_por: string | null
          condicao_pagamento: string | null
          created_at: string
          cubagem_total: number | null
          data_previsao_logistica: string | null
          entregue_em: string | null
          entregue_por: string | null
          id: string
          notificado_faturamento_em: string | null
          notificado_faturamento_por: string | null
          observacao_logistica: string | null
          observacoes: string | null
          previsao_entrega_dias: number | null
          programado_em: string | null
          programado_por: string | null
          romaneio_carreta_id: string | null
          status: string | null
          status_compras: string
          status_faturamento: string
          status_logistica: string
          status_transacao: string
          tipo_faturamento: string | null
          total: number | null
          url_nota_fiscal: string | null
          url_pedido_compra: string | null
          vendedor_nome: string
        }
        Insert: {
          caminhao_id?: string | null
          cliente_id: string
          codigo_carreta?: string | null
          coletado_em?: string | null
          coletado_por?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          cubagem_total?: number | null
          data_previsao_logistica?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          notificado_faturamento_em?: string | null
          notificado_faturamento_por?: string | null
          observacao_logistica?: string | null
          observacoes?: string | null
          previsao_entrega_dias?: number | null
          programado_em?: string | null
          programado_por?: string | null
          romaneio_carreta_id?: string | null
          status?: string | null
          status_compras?: string
          status_faturamento?: string
          status_logistica?: string
          status_transacao?: string
          tipo_faturamento?: string | null
          total?: number | null
          url_nota_fiscal?: string | null
          url_pedido_compra?: string | null
          vendedor_nome: string
        }
        Update: {
          caminhao_id?: string | null
          cliente_id?: string
          codigo_carreta?: string | null
          coletado_em?: string | null
          coletado_por?: string | null
          condicao_pagamento?: string | null
          created_at?: string
          cubagem_total?: number | null
          data_previsao_logistica?: string | null
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          notificado_faturamento_em?: string | null
          notificado_faturamento_por?: string | null
          observacao_logistica?: string | null
          observacoes?: string | null
          previsao_entrega_dias?: number | null
          programado_em?: string | null
          programado_por?: string | null
          romaneio_carreta_id?: string | null
          status?: string | null
          status_compras?: string
          status_faturamento?: string
          status_logistica?: string
          status_transacao?: string
          tipo_faturamento?: string | null
          total?: number | null
          url_nota_fiscal?: string | null
          url_pedido_compra?: string | null
          vendedor_nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_nuvem_caminhao_id_fkey"
            columns: ["caminhao_id"]
            isOneToOne: false
            referencedRelation: "caminhao_nuvem"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_nuvem_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes_nuvem"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_nuvem_romaneio_carreta_id_fkey"
            columns: ["romaneio_carreta_id"]
            isOneToOne: false
            referencedRelation: "romaneios_carreta"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos_nuvem: {
        Row: {
          atualizado_em: string | null
          codigo: string
          created_at: string
          cubagem: number | null
          custo_atual: number
          custo_base: number | null
          descricao: string
          id: string
          markup_base: number | null
          unidade: string | null
        }
        Insert: {
          atualizado_em?: string | null
          codigo: string
          created_at?: string
          cubagem?: number | null
          custo_atual?: number
          custo_base?: number | null
          descricao: string
          id?: string
          markup_base?: number | null
          unidade?: string | null
        }
        Update: {
          atualizado_em?: string | null
          codigo?: string
          created_at?: string
          cubagem?: number | null
          custo_atual?: number
          custo_base?: number | null
          descricao?: string
          id?: string
          markup_base?: number | null
          unidade?: string | null
        }
        Relationships: []
      }
      romaneios_carreta: {
        Row: {
          codigo_carreta: string
          created_at: string
          created_by: string | null
          cubagem_total_carreta: number | null
          data_previsao_saida: string | null
          id: string
          motorista_nome: string | null
          observacoes: string | null
          placa_veiculo: string | null
          status_carreta: string | null
          valor_total_carreta: number | null
        }
        Insert: {
          codigo_carreta: string
          created_at?: string
          created_by?: string | null
          cubagem_total_carreta?: number | null
          data_previsao_saida?: string | null
          id?: string
          motorista_nome?: string | null
          observacoes?: string | null
          placa_veiculo?: string | null
          status_carreta?: string | null
          valor_total_carreta?: number | null
        }
        Update: {
          codigo_carreta?: string
          created_at?: string
          created_by?: string | null
          cubagem_total_carreta?: number | null
          data_previsao_saida?: string | null
          id?: string
          motorista_nome?: string | null
          observacoes?: string | null
          placa_veiculo?: string | null
          status_carreta?: string | null
          valor_total_carreta?: number | null
        }
        Relationships: []
      }
      tabelas_preco: {
        Row: {
          created_at: string
          id: string
          nome_tabela: string
          preco: number
          produto_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome_tabela: string
          preco?: number
          produto_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nome_tabela?: string
          preco?: number
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_nuvem"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weekly_achievements: {
        Row: {
          bateu_meta: boolean
          created_at: string | null
          faturamento_snapshot: number | null
          id: string
          mes_ano: string
          meta_acumulada_snapshot: number | null
          semana_numero: number
          vendedor_nome: string
        }
        Insert: {
          bateu_meta: boolean
          created_at?: string | null
          faturamento_snapshot?: number | null
          id?: string
          mes_ano: string
          meta_acumulada_snapshot?: number | null
          semana_numero: number
          vendedor_nome: string
        }
        Update: {
          bateu_meta?: boolean
          created_at?: string | null
          faturamento_snapshot?: number | null
          id?: string
          mes_ano?: string
          meta_acumulada_snapshot?: number | null
          semana_numero?: number
          vendedor_nome?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "diretoria"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["diretoria"],
    },
  },
} as const
