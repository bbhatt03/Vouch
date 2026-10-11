
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "companies": {
                  Row: {
                    "domain": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "domain": string,"id"?: string,"name": string
                  }
                  Update: {
                    "domain"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"connections": {
                  Row: {
                    "applicant_id": string,"created_at": string,"id": string,"responded_at": string | null,"reviewer_id": string,"status": Database["public"]['Enums']["connection_status"],"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_id": string,"created_at"?: string,"id"?: string,"responded_at"?: string | null,"reviewer_id": string,"status"?: Database["public"]['Enums']["connection_status"],"ticket_id": string
                  }
                  Update: {
                    "applicant_id"?: string,"created_at"?: string,"id"?: string,"responded_at"?: string | null,"reviewer_id"?: string,"status"?: Database["public"]['Enums']["connection_status"],"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "connections_applicant_id_fkey"
      columns: ["applicant_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "connections_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "connections_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: true
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"email_verifications": {
                  Row: {
                    "attempts": number,"code_hash": string | null,"consumed_at": string | null,"created_at": string,"domain": string | null,"email_hash": string | null,"expires_at": string,"id": string,"inbound_token": string | null,"method": Database["public"]['Enums']["verification_method"],"purpose": Database["public"]['Enums']["verification_purpose"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"code_hash"?: string | null,"consumed_at"?: string | null,"created_at"?: string,"domain"?: string | null,"email_hash"?: string | null,"expires_at": string,"id"?: string,"inbound_token"?: string | null,"method": Database["public"]['Enums']["verification_method"],"purpose": Database["public"]['Enums']["verification_purpose"],"user_id": string
                  }
                  Update: {
                    "attempts"?: number,"code_hash"?: string | null,"consumed_at"?: string | null,"created_at"?: string,"domain"?: string | null,"email_hash"?: string | null,"expires_at"?: string,"id"?: string,"inbound_token"?: string | null,"method"?: Database["public"]['Enums']["verification_method"],"purpose"?: Database["public"]['Enums']["verification_purpose"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "email_verifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"connection_id": string,"created_at": string,"id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"connection_id": string,"created_at"?: string,"id"?: string,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"connection_id"?: string,"created_at"?: string,"id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_connection_id_fkey"
      columns: ["connection_id"]
isOneToOne: false
      referencedRelation: "connections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "active_mode": Database["public"]['Enums']["app_mode"],"created_at": string,"full_name": string,"handle": string,"id": string,"student_domain": string | null,"student_email_hash": string | null,"student_verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active_mode"?: Database["public"]['Enums']["app_mode"],"created_at"?: string,"full_name"?: string,"handle": string,"id": string,"student_domain"?: string | null,"student_email_hash"?: string | null,"student_verified_at"?: string | null
                  }
                  Update: {
                    "active_mode"?: Database["public"]['Enums']["app_mode"],"created_at"?: string,"full_name"?: string,"handle"?: string,"id"?: string,"student_domain"?: string | null,"student_email_hash"?: string | null,"student_verified_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"resumes": {
                  Row: {
                    "created_at": string,"id": string,"label": string,"owner_id": string,"page_count": number,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"label"?: string,"owner_id": string,"page_count": number,"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"label"?: string,"owner_id"?: string,"page_count"?: number,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "resumes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"review_pins": {
                  Row: {
                    "id": string,"note": string,"page": number,"ticket_id": string,"x": number,"y": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"note": string,"page": number,"ticket_id": string,"x": number,"y": number
                  }
                  Update: {
                    "id"?: string,"note"?: string,"page"?: number,"ticket_id"?: string,"x"?: number,"y"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_pins_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"review_transcripts": {
                  Row: {
                    "final_text": string,"segments": NonNullable<Json>,"speech_duration_ms": number,"speech_word_count": number,"ticket_id": string,"typed_word_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "final_text": string,"segments": NonNullable<Json>,"speech_duration_ms": number,"speech_word_count": number,"ticket_id": string,"typed_word_count": number
                  }
                  Update: {
                    "final_text"?: string,"segments"?: NonNullable<Json>,"speech_duration_ms"?: number,"speech_word_count"?: number,"ticket_id"?: string,"typed_word_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "review_transcripts_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: true
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"reviewer_profiles": {
                  Row: {
                    "alias": string,"auto_accept": boolean,"avg_turnaround_minutes": number | null,"company_id": string,"max_slots": number,"payouts_enabled": boolean,"status": Database["public"]['Enums']["reviewer_status"],"stripe_account_id": string | null,"user_id": string,"verified_at": string,"work_email_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alias": string,"auto_accept"?: boolean,"avg_turnaround_minutes"?: number | null,"company_id": string,"max_slots"?: number,"payouts_enabled"?: boolean,"status"?: Database["public"]['Enums']["reviewer_status"],"stripe_account_id"?: string | null,"user_id": string,"verified_at"?: string,"work_email_hash": string
                  }
                  Update: {
                    "alias"?: string,"auto_accept"?: boolean,"avg_turnaround_minutes"?: number | null,"company_id"?: string,"max_slots"?: number,"payouts_enabled"?: boolean,"status"?: Database["public"]['Enums']["reviewer_status"],"stripe_account_id"?: string | null,"user_id"?: string,"verified_at"?: string,"work_email_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviewer_profiles_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviewer_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviewer_tags": {
                  Row: {
                    "reviewer_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "reviewer_id": string,"tag_id": string
                  }
                  Update: {
                    "reviewer_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviewer_tags_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "reviewer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "reviewer_tags_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "high_potential": boolean,"submitted_at": string,"summary": string,"ticket_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "high_potential"?: boolean,"submitted_at"?: string,"summary"?: string,"ticket_id": string
                  }
                  Update: {
                    "high_potential"?: boolean,"submitted_at"?: string,"summary"?: string,"ticket_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_ticket_id_fkey"
      columns: ["ticket_id"]
isOneToOne: true
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    }
                  ]
                },"stripe_events": {
                  Row: {
                    "id": string,"received_at": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"received_at"?: string,"type": string
                  }
                  Update: {
                    "id"?: string,"received_at"?: string,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tags": {
                  Row: {
                    "id": string,"kind": Database["public"]['Enums']["tag_kind"],"label": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": Database["public"]['Enums']["tag_kind"],"label": string,"slug": string
                  }
                  Update: {
                    "id"?: string,"kind"?: Database["public"]['Enums']["tag_kind"],"label"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"tickets": {
                  Row: {
                    "applicant_id": string,"claim_expires_at": string | null,"claimed_at": string | null,"company_id": string | null,"cover_letter_text": string | null,"created_at": string,"deferred_payout_cents": number,"direct_reviewer_id": string | null,"express": boolean,"express_deadline": string | null,"hard_deadline": string | null,"id": string,"industry_tag_id": string | null,"mode": Database["public"]['Enums']["feedback_mode"],"paid_at": string | null,"parent_ticket_id": string | null,"payout_claimed_at": string | null,"payout_status": Database["public"]['Enums']["payout_status"],"pending_refund_key": string | null,"platform_fee_cents": number,"price_cents": number,"reassign_count": number,"refund_pending_cents": number,"refunded_cents": number,"released_reviewer_id": string | null,"resume_id": string,"reviewer_id": string | null,"reviewer_payout_cents": number,"role_weights": NonNullable<Json>,"status": Database["public"]['Enums']["ticket_status"],"stripe_checkout_session_id": string | null,"stripe_payment_intent_id": string | null,"stripe_refund_ids": (string)[],"stripe_transfer_id": string | null,"submitted_at": string | null,"v2_token": boolean,"v2_token_used": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "applicant_id": string,"claim_expires_at"?: string | null,"claimed_at"?: string | null,"company_id"?: string | null,"cover_letter_text"?: string | null,"created_at"?: string,"deferred_payout_cents"?: number,"direct_reviewer_id"?: string | null,"express"?: boolean,"express_deadline"?: string | null,"hard_deadline"?: string | null,"id"?: string,"industry_tag_id"?: string | null,"mode": Database["public"]['Enums']["feedback_mode"],"paid_at"?: string | null,"parent_ticket_id"?: string | null,"payout_claimed_at"?: string | null,"payout_status"?: Database["public"]['Enums']["payout_status"],"pending_refund_key"?: string | null,"platform_fee_cents"?: number,"price_cents"?: number,"reassign_count"?: number,"refund_pending_cents"?: number,"refunded_cents"?: number,"released_reviewer_id"?: string | null,"resume_id": string,"reviewer_id"?: string | null,"reviewer_payout_cents"?: number,"role_weights"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["ticket_status"],"stripe_checkout_session_id"?: string | null,"stripe_payment_intent_id"?: string | null,"stripe_refund_ids"?: (string)[],"stripe_transfer_id"?: string | null,"submitted_at"?: string | null,"v2_token"?: boolean,"v2_token_used"?: boolean
                  }
                  Update: {
                    "applicant_id"?: string,"claim_expires_at"?: string | null,"claimed_at"?: string | null,"company_id"?: string | null,"cover_letter_text"?: string | null,"created_at"?: string,"deferred_payout_cents"?: number,"direct_reviewer_id"?: string | null,"express"?: boolean,"express_deadline"?: string | null,"hard_deadline"?: string | null,"id"?: string,"industry_tag_id"?: string | null,"mode"?: Database["public"]['Enums']["feedback_mode"],"paid_at"?: string | null,"parent_ticket_id"?: string | null,"payout_claimed_at"?: string | null,"payout_status"?: Database["public"]['Enums']["payout_status"],"pending_refund_key"?: string | null,"platform_fee_cents"?: number,"price_cents"?: number,"reassign_count"?: number,"refund_pending_cents"?: number,"refunded_cents"?: number,"released_reviewer_id"?: string | null,"resume_id"?: string,"reviewer_id"?: string | null,"reviewer_payout_cents"?: number,"role_weights"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["ticket_status"],"stripe_checkout_session_id"?: string | null,"stripe_payment_intent_id"?: string | null,"stripe_refund_ids"?: (string)[],"stripe_transfer_id"?: string | null,"submitted_at"?: string | null,"v2_token"?: boolean,"v2_token_used"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "tickets_applicant_id_fkey"
      columns: ["applicant_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_direct_reviewer_id_fkey"
      columns: ["direct_reviewer_id"]
isOneToOne: false
      referencedRelation: "reviewer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "tickets_industry_tag_id_fkey"
      columns: ["industry_tag_id"]
isOneToOne: false
      referencedRelation: "tags"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_parent_ticket_id_fkey"
      columns: ["parent_ticket_id"]
isOneToOne: false
      referencedRelation: "tickets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_released_reviewer_id_fkey"
      columns: ["released_reviewer_id"]
isOneToOne: false
      referencedRelation: "reviewer_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "tickets_resume_id_fkey"
      columns: ["resume_id"]
isOneToOne: false
      referencedRelation: "resumes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tickets_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "reviewer_profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "claim_ticket":
{ Args: { "p_now"?: string,"p_reviewer": string,"p_ticket": string }; Returns: boolean
                           },
"get_counterpart_identity":
{ Args: { "p_connection": string }; Returns: {
              "company_name": string,"counterpart_role": string,"email": string,"full_name": string,"student_domain": string
            }[]
                           },
"list_reviewer_cards":
{ Args: { "p_company"?: string }; Returns: {
              "alias": string,"avg_turnaround_minutes": number,"company_name": string,"tags": (string)[],"user_id": string
            }[]
                           },
"match_score":
{ Args: { "p_reviewer": string,"p_ticket": Omit<Database["public"]['Tables']["tickets"]['Row'], Database["public"]['Tables']["tickets"]['ComputedFields']> }; Returns: number
                           },
"pick_auto_accept_reviewer":
{ Args: { "p_ticket": string }; Returns: string
                           },
"register_otp_attempt":
{ Args: { "p_id": string }; Returns: number
                           },
"reviewer_active_count":
{ Args: { "p_reviewer": string }; Returns: number
                           },
"reviewer_eligible":
{ Args: { "p_reviewer": string,"p_ticket": Omit<Database["public"]['Tables']["tickets"]['Row'], Database["public"]['Tables']["tickets"]['ComputedFields']> }; Returns: boolean
                           },
"reviewer_queue":
{ Args: { "p_reviewer": string }; Returns: {
              "company_name": string,"express": boolean,"express_deadline": string,"hard_deadline": string,"has_cover_letter": boolean,"industry_label": string,"is_direct": boolean,"is_v2": boolean,"match_score": number,"mode": Database["public"]['Enums']["feedback_mode"],"payout_cents": number,"role_weights": Json,"student_domain": string,"ticket_id": string
            }[]
                           },
"shares_role_tag":
{ Args: { "p_reviewer": string,"p_ticket": Omit<Database["public"]['Tables']["tickets"]['Row'], Database["public"]['Tables']["tickets"]['ComputedFields']> }; Returns: boolean
                           },
"sla_score":
{ Args: { "p_reviewer": string }; Returns: number
                           },
"ticket_visible_to":
{ Args: { "p_reviewer": string,"p_ticket": Omit<Database["public"]['Tables']["tickets"]['Row'], Database["public"]['Tables']["tickets"]['ComputedFields']> }; Returns: boolean
                           },
"valid_role_weights":
{ Args: { "w": Json }; Returns: boolean
                           }
          }
          Enums: {
            "app_mode": "applicant"|"reviewer","connection_status": "pending"|"accepted"|"declined","feedback_mode": "general"|"specialized","payout_status": "none"|"pending_payout"|"transferred","reviewer_status": "active"|"vacation","tag_kind": "industry"|"role","ticket_status": "draft"|"pending_payment"|"queued"|"claimed"|"submitted"|"completed"|"refunded"|"cancelled","verification_method": "otp"|"inbound","verification_purpose": "student"|"work"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_mode": ["applicant", "reviewer"],"connection_status": ["pending", "accepted", "declined"],"feedback_mode": ["general", "specialized"],"payout_status": ["none", "pending_payout", "transferred"],"reviewer_status": ["active", "vacation"],"tag_kind": ["industry", "role"],"ticket_status": ["draft", "pending_payment", "queued", "claimed", "submitted", "completed", "refunded", "cancelled"],"verification_method": ["otp", "inbound"],"verification_purpose": ["student", "work"]
          }
        }
} as const
