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
      adaptive_study_roadmaps: {
        Row: {
          created_at: string
          exam_date: string
          generated_at: string | null
          id: string
          is_active: boolean | null
          roadmap_data: Json
          student_context: Json | null
          student_id: string
          subject: string
          target_grade: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          exam_date: string
          generated_at?: string | null
          id?: string
          is_active?: boolean | null
          roadmap_data?: Json
          student_context?: Json | null
          student_id: string
          subject: string
          target_grade?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          exam_date?: string
          generated_at?: string | null
          id?: string
          is_active?: boolean | null
          roadmap_data?: Json
          student_context?: Json | null
          student_id?: string
          subject?: string
          target_grade?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_confidence_calibration: {
        Row: {
          actual_accuracy: number
          created_at: string | null
          id: string
          last_updated: string | null
          reported_confidence_range: unknown
          sample_size: number
          subject: string
        }
        Insert: {
          actual_accuracy: number
          created_at?: string | null
          id?: string
          last_updated?: string | null
          reported_confidence_range: unknown
          sample_size?: number
          subject: string
        }
        Update: {
          actual_accuracy?: number
          created_at?: string | null
          id?: string
          last_updated?: string | null
          reported_confidence_range?: unknown
          sample_size?: number
          subject?: string
        }
        Relationships: []
      }
      ai_evaluation_review_queue: {
        Row: {
          agrees_with_ai: boolean | null
          ai_confidence: number | null
          ai_evaluation: string
          ai_score: number | null
          assigned_at: string | null
          assigned_to: string | null
          created_at: string | null
          disagreement_reason: string | null
          evaluation_id: string
          evaluation_type: string
          expert_feedback: string | null
          expert_score: number | null
          id: string
          priority: string | null
          question_text: string
          review_status: string | null
          reviewed_at: string | null
          sample_reason: string | null
          sampled_at: string | null
          student_answer: string
          student_id: string
          subject: string
          topic: string | null
          updated_at: string | null
        }
        Insert: {
          agrees_with_ai?: boolean | null
          ai_confidence?: number | null
          ai_evaluation: string
          ai_score?: number | null
          assigned_at?: string | null
          assigned_to?: string | null
          created_at?: string | null
          disagreement_reason?: string | null
          evaluation_id: string
          evaluation_type: string
          expert_feedback?: string | null
          expert_score?: number | null
          id?: string
          priority?: string | null
          question_text: string
          review_status?: string | null
          reviewed_at?: string | null
          sample_reason?: string | null
          sampled_at?: string | null
          student_answer: string
          student_id: string
          subject: string
          topic?: string | null
          updated_at?: string | null
        }
        Update: {
          agrees_with_ai?: boolean | null
          ai_confidence?: number | null
          ai_evaluation?: string
          ai_score?: number | null
          assigned_at?: string | null
          assigned_to?: string | null
          created_at?: string | null
          disagreement_reason?: string | null
          evaluation_id?: string
          evaluation_type?: string
          expert_feedback?: string | null
          expert_score?: number | null
          id?: string
          priority?: string | null
          question_text?: string
          review_status?: string | null
          reviewed_at?: string | null
          sample_reason?: string | null
          sampled_at?: string | null
          student_answer?: string
          student_id?: string
          subject?: string
          topic?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      ai_prompt_adjustments: {
        Row: {
          adjustment_rationale: string
          adjustment_type: string
          applied_at: string | null
          approval_status: string | null
          approved_by: string | null
          created_at: string | null
          error_examples: Json | null
          expected_improvement: number | null
          id: string
          new_prompt_snippet: string | null
          post_adjustment_accuracy: number | null
          pre_adjustment_accuracy: number | null
          previous_prompt_snippet: string | null
          problem_description: string
          proposed_by: string
          tutor_type: string
          updated_at: string | null
        }
        Insert: {
          adjustment_rationale: string
          adjustment_type: string
          applied_at?: string | null
          approval_status?: string | null
          approved_by?: string | null
          created_at?: string | null
          error_examples?: Json | null
          expected_improvement?: number | null
          id?: string
          new_prompt_snippet?: string | null
          post_adjustment_accuracy?: number | null
          pre_adjustment_accuracy?: number | null
          previous_prompt_snippet?: string | null
          problem_description: string
          proposed_by: string
          tutor_type: string
          updated_at?: string | null
        }
        Update: {
          adjustment_rationale?: string
          adjustment_type?: string
          applied_at?: string | null
          approval_status?: string | null
          approved_by?: string | null
          created_at?: string | null
          error_examples?: Json | null
          expected_improvement?: number | null
          id?: string
          new_prompt_snippet?: string | null
          post_adjustment_accuracy?: number | null
          pre_adjustment_accuracy?: number | null
          previous_prompt_snippet?: string | null
          problem_description?: string
          proposed_by?: string
          tutor_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      algorithm_metrics: {
        Row: {
          calculated_at: string
          confidence_level: number | null
          id: string
          metadata: Json | null
          metric_type: string
          sample_size: number
          subject: string | null
          value: number
        }
        Insert: {
          calculated_at?: string
          confidence_level?: number | null
          id?: string
          metadata?: Json | null
          metric_type: string
          sample_size: number
          subject?: string | null
          value: number
        }
        Update: {
          calculated_at?: string
          confidence_level?: number | null
          id?: string
          metadata?: Json | null
          metric_type?: string
          sample_size?: number
          subject?: string | null
          value?: number
        }
        Relationships: []
      }
      answer_validation_metrics: {
        Row: {
          accuracy_rate: number | null
          ai_agreement_count: number | null
          ai_disagreement_count: number | null
          avg_ai_confidence: number | null
          avg_expert_score: number | null
          avg_score_difference: number | null
          confidence_accuracy_correlation: number | null
          created_at: string | null
          evaluation_type: string
          expert_reviewed_count: number | null
          id: string
          overscoring_count: number | null
          period_end: string
          period_start: string
          subject: string
          topic: string | null
          total_evaluations: number | null
          underscoring_count: number | null
          updated_at: string | null
        }
        Insert: {
          accuracy_rate?: number | null
          ai_agreement_count?: number | null
          ai_disagreement_count?: number | null
          avg_ai_confidence?: number | null
          avg_expert_score?: number | null
          avg_score_difference?: number | null
          confidence_accuracy_correlation?: number | null
          created_at?: string | null
          evaluation_type: string
          expert_reviewed_count?: number | null
          id?: string
          overscoring_count?: number | null
          period_end: string
          period_start: string
          subject: string
          topic?: string | null
          total_evaluations?: number | null
          underscoring_count?: number | null
          updated_at?: string | null
        }
        Update: {
          accuracy_rate?: number | null
          ai_agreement_count?: number | null
          ai_disagreement_count?: number | null
          avg_ai_confidence?: number | null
          avg_expert_score?: number | null
          avg_score_difference?: number | null
          confidence_accuracy_correlation?: number | null
          created_at?: string | null
          evaluation_type?: string
          expert_reviewed_count?: number | null
          id?: string
          overscoring_count?: number | null
          period_end?: string
          period_start?: string
          subject?: string
          topic?: string | null
          total_evaluations?: number | null
          underscoring_count?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      answer_verifications: {
        Row: {
          created_at: string | null
          id: string
          is_correct: boolean | null
          question_id: string
          student_answer: string
          student_id: string
          tutor_feedback: string | null
          verification_method: string
          verified_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id: string
          student_answer: string
          student_id: string
          tutor_feedback?: string | null
          verification_method: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_correct?: boolean | null
          question_id?: string
          student_answer?: string
          student_id?: string
          tutor_feedback?: string | null
          verification_method?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "answer_verifications_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          institute_id: string
          is_active: boolean
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          permissions: Json
          rate_limit_per_minute: number
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          institute_id: string
          is_active?: boolean
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          permissions?: Json
          rate_limit_per_minute?: number
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          institute_id?: string
          is_active?: boolean
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          permissions?: Json
          rate_limit_per_minute?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_member_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_public_info"
            referencedColumns: ["id"]
          },
        ]
      }
      api_student_mappings: {
        Row: {
          created_at: string
          external_student_id: string
          id: string
          institute_id: string
          internal_student_id: string
        }
        Insert: {
          created_at?: string
          external_student_id: string
          id?: string
          institute_id: string
          internal_student_id: string
        }
        Update: {
          created_at?: string
          external_student_id?: string
          id?: string
          institute_id?: string
          internal_student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_student_mappings_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_student_mappings_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_member_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_student_mappings_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_public_info"
            referencedColumns: ["id"]
          },
        ]
      }
      api_usage_logs: {
        Row: {
          api_key_id: string
          endpoint: string
          id: string
          latency_ms: number | null
          request_timestamp: string
          response_status: number
          student_external_id: string | null
          tokens_used: number | null
        }
        Insert: {
          api_key_id: string
          endpoint: string
          id?: string
          latency_ms?: number | null
          request_timestamp?: string
          response_status: number
          student_external_id?: string | null
          tokens_used?: number | null
        }
        Update: {
          api_key_id?: string
          endpoint?: string
          id?: string
          latency_ms?: number | null
          request_timestamp?: string
          response_status?: number
          student_external_id?: string | null
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_logs_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_user_feedback: {
        Row: {
          category: string | null
          created_at: string | null
          feedback_text: string
          id: string
          sentiment: string | null
          user_id: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          feedback_text: string
          id?: string
          sentiment?: string | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          feedback_text?: string
          id?: string
          sentiment?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      calibration_windows: {
        Row: {
          actual_accuracy: number
          calibration_gap: number | null
          created_at: string | null
          id: string
          reported_confidence_range: unknown
          sample_size: number | null
          subject: string
          window_end: string
          window_start: string
          window_type: string
        }
        Insert: {
          actual_accuracy: number
          calibration_gap?: number | null
          created_at?: string | null
          id?: string
          reported_confidence_range: unknown
          sample_size?: number | null
          subject: string
          window_end: string
          window_start: string
          window_type: string
        }
        Update: {
          actual_accuracy?: number
          calibration_gap?: number | null
          created_at?: string | null
          id?: string
          reported_confidence_range?: unknown
          sample_size?: number | null
          subject?: string
          window_end?: string
          window_start?: string
          window_type?: string
        }
        Relationships: []
      }
      case_law_database: {
        Row: {
          bench_strength: number | null
          case_citation: string
          case_name: string
          constitutional_provisions: string[] | null
          court: string
          created_at: string | null
          id: string
          importance_level: string | null
          judges: string[] | null
          judgment_date: string
          judgment_summary: string
          judgment_year: number
          key_issue: string
          key_principles: Json | null
          overruled_cases: string[] | null
          source_citation: string
          updated_at: string | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          bench_strength?: number | null
          case_citation: string
          case_name: string
          constitutional_provisions?: string[] | null
          court: string
          created_at?: string | null
          id?: string
          importance_level?: string | null
          judges?: string[] | null
          judgment_date: string
          judgment_summary: string
          judgment_year: number
          key_issue: string
          key_principles?: Json | null
          overruled_cases?: string[] | null
          source_citation: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          bench_strength?: number | null
          case_citation?: string
          case_name?: string
          constitutional_provisions?: string[] | null
          court?: string
          created_at?: string | null
          id?: string
          importance_level?: string | null
          judges?: string[] | null
          judgment_date?: string
          judgment_summary?: string
          judgment_year?: number
          key_issue?: string
          key_principles?: Json | null
          overruled_cases?: string[] | null
          source_citation?: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      chapter_topic_progress: {
        Row: {
          attempts: number | null
          chapter_index: number
          chapter_title: string
          created_at: string | null
          id: string
          last_attempt_at: string | null
          mastered_at: string | null
          mastery_score: number | null
          mastery_status: string | null
          student_id: string
          student_textbook_id: string
          topic_index: number
          topic_name: string
          updated_at: string | null
        }
        Insert: {
          attempts?: number | null
          chapter_index: number
          chapter_title: string
          created_at?: string | null
          id?: string
          last_attempt_at?: string | null
          mastered_at?: string | null
          mastery_score?: number | null
          mastery_status?: string | null
          student_id: string
          student_textbook_id: string
          topic_index: number
          topic_name: string
          updated_at?: string | null
        }
        Update: {
          attempts?: number | null
          chapter_index?: number
          chapter_title?: string
          created_at?: string | null
          id?: string
          last_attempt_at?: string | null
          mastered_at?: string | null
          mastery_score?: number | null
          mastery_status?: string | null
          student_id?: string
          student_textbook_id?: string
          topic_index?: number
          topic_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_topic_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_topic_progress_student_textbook_id_fkey"
            columns: ["student_textbook_id"]
            isOneToOne: false
            referencedRelation: "student_textbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_students: {
        Row: {
          classroom_id: string
          id: string
          is_active: boolean
          joined_at: string
          roll_number: string | null
          student_id: string
        }
        Insert: {
          classroom_id: string
          id?: string
          is_active?: boolean
          joined_at?: string
          roll_number?: string | null
          student_id: string
        }
        Update: {
          classroom_id?: string
          id?: string
          is_active?: boolean
          joined_at?: string
          roll_number?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_students_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      classroom_teachers: {
        Row: {
          assigned_at: string
          classroom_id: string
          id: string
          is_active: boolean
          is_class_teacher: boolean
          subject: string
          teacher_id: string
        }
        Insert: {
          assigned_at?: string
          classroom_id: string
          id?: string
          is_active?: boolean
          is_class_teacher?: boolean
          subject: string
          teacher_id: string
        }
        Update: {
          assigned_at?: string
          classroom_id?: string
          id?: string
          is_active?: boolean
          is_class_teacher?: boolean
          subject?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "classroom_teachers_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      classrooms: {
        Row: {
          academic_year: string
          created_at: string
          grade: number
          id: string
          institute_id: string
          is_active: boolean
          name: string
          section: string
        }
        Insert: {
          academic_year?: string
          created_at?: string
          grade: number
          id?: string
          institute_id: string
          is_active?: boolean
          name: string
          section: string
        }
        Update: {
          academic_year?: string
          created_at?: string
          grade?: number
          id?: string
          institute_id?: string
          is_active?: boolean
          name?: string
          section?: string
        }
        Relationships: [
          {
            foreignKeyName: "classrooms_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classrooms_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_member_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classrooms_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_public_info"
            referencedColumns: ["id"]
          },
        ]
      }
      concept_explanations: {
        Row: {
          academic_level: string
          common_misconceptions: string[] | null
          concept_name: string
          created_at: string
          difficulty_level: string
          explanation_content: Json
          id: string
          last_accessed_at: string | null
          prerequisites: string[] | null
          real_world_examples: string[] | null
          related_concepts: string[] | null
          student_id: string
          subject: string
          times_accessed: number | null
          topic: string
        }
        Insert: {
          academic_level: string
          common_misconceptions?: string[] | null
          concept_name: string
          created_at?: string
          difficulty_level: string
          explanation_content: Json
          id?: string
          last_accessed_at?: string | null
          prerequisites?: string[] | null
          real_world_examples?: string[] | null
          related_concepts?: string[] | null
          student_id: string
          subject: string
          times_accessed?: number | null
          topic: string
        }
        Update: {
          academic_level?: string
          common_misconceptions?: string[] | null
          concept_name?: string
          created_at?: string
          difficulty_level?: string
          explanation_content?: Json
          id?: string
          last_accessed_at?: string | null
          prerequisites?: string[] | null
          real_world_examples?: string[] | null
          related_concepts?: string[] | null
          student_id?: string
          subject?: string
          times_accessed?: number | null
          topic?: string
        }
        Relationships: []
      }
      confidence_thresholds: {
        Row: {
          auto_accept_threshold: number
          calibration_quality: number | null
          confidence_max: number
          confidence_min: number
          created_at: string | null
          id: string
          last_adjusted: string | null
          sampling_rate: number
          subject: string
        }
        Insert: {
          auto_accept_threshold?: number
          calibration_quality?: number | null
          confidence_max?: number
          confidence_min?: number
          created_at?: string | null
          id?: string
          last_adjusted?: string | null
          sampling_rate?: number
          subject: string
        }
        Update: {
          auto_accept_threshold?: number
          calibration_quality?: number | null
          confidence_max?: number
          confidence_min?: number
          created_at?: string | null
          id?: string
          last_adjusted?: string | null
          sampling_rate?: number
          subject?: string
        }
        Relationships: []
      }
      constitutional_facts: {
        Row: {
          created_at: string | null
          description: string
          enacted_date: string | null
          fact_type: string
          id: string
          key_provisions: Json | null
          reference_number: string
          related_articles: string[] | null
          related_cases: string[] | null
          source_citation: string
          title: string
          updated_at: string | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string | null
          description: string
          enacted_date?: string | null
          fact_type: string
          id?: string
          key_provisions?: Json | null
          reference_number: string
          related_articles?: string[] | null
          related_cases?: string[] | null
          source_citation: string
          title: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string
          enacted_date?: string | null
          fact_type?: string
          id?: string
          key_provisions?: Json | null
          reference_number?: string
          related_articles?: string[] | null
          related_cases?: string[] | null
          source_citation?: string
          title?: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      curriculum: {
        Row: {
          created_at: string | null
          difficulty: string
          grade: number
          id: string
          order_index: number
          prerequisites: string[] | null
          subject: string
          topic: string
        }
        Insert: {
          created_at?: string | null
          difficulty: string
          grade: number
          id?: string
          order_index: number
          prerequisites?: string[] | null
          subject: string
          topic: string
        }
        Update: {
          created_at?: string | null
          difficulty?: string
          grade?: number
          id?: string
          order_index?: number
          prerequisites?: string[] | null
          subject?: string
          topic?: string
        }
        Relationships: []
      }
      curriculum_syllabus: {
        Row: {
          board: string
          country: string | null
          created_at: string
          degree_program: string | null
          education_level: string | null
          education_system: string | null
          grade: number | null
          id: string
          subject: string
          topics: Json
          updated_at: string
          year: number | null
        }
        Insert: {
          board: string
          country?: string | null
          created_at?: string
          degree_program?: string | null
          education_level?: string | null
          education_system?: string | null
          grade?: number | null
          id?: string
          subject: string
          topics?: Json
          updated_at?: string
          year?: number | null
        }
        Update: {
          board?: string
          country?: string | null
          created_at?: string
          degree_program?: string | null
          education_level?: string | null
          education_system?: string | null
          grade?: number | null
          id?: string
          subject?: string
          topics?: Json
          updated_at?: string
          year?: number | null
        }
        Relationships: []
      }
      curriculum_textbook_references: {
        Row: {
          ai_analysis_data: Json | null
          ai_tutor_function: string | null
          book_title: string
          chapters: Json
          created_at: string | null
          curriculum_type: string
          edition: string | null
          grade_level: string
          id: string
          is_official: boolean | null
          isbn: string | null
          popularity_score: number | null
          publication_year: number | null
          published_at: string | null
          publisher: string | null
          reference_image_url: string | null
          search_vector: unknown
          state: string | null
          status: string | null
          sub_subject: string | null
          sub_subjects: string[] | null
          subject: string
          topics_complete: boolean | null
          total_chapters: number
          updated_at: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          ai_analysis_data?: Json | null
          ai_tutor_function?: string | null
          book_title: string
          chapters?: Json
          created_at?: string | null
          curriculum_type: string
          edition?: string | null
          grade_level: string
          id?: string
          is_official?: boolean | null
          isbn?: string | null
          popularity_score?: number | null
          publication_year?: number | null
          published_at?: string | null
          publisher?: string | null
          reference_image_url?: string | null
          search_vector?: unknown
          state?: string | null
          status?: string | null
          sub_subject?: string | null
          sub_subjects?: string[] | null
          subject: string
          topics_complete?: boolean | null
          total_chapters: number
          updated_at?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          ai_analysis_data?: Json | null
          ai_tutor_function?: string | null
          book_title?: string
          chapters?: Json
          created_at?: string | null
          curriculum_type?: string
          edition?: string | null
          grade_level?: string
          id?: string
          is_official?: boolean | null
          isbn?: string | null
          popularity_score?: number | null
          publication_year?: number | null
          published_at?: string | null
          publisher?: string | null
          reference_image_url?: string | null
          search_vector?: unknown
          state?: string | null
          status?: string | null
          sub_subject?: string | null
          sub_subjects?: string[] | null
          subject?: string
          topics_complete?: boolean | null
          total_chapters?: number
          updated_at?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      degree_programs: {
        Row: {
          country: string
          created_at: string
          degree_type: string
          description: string | null
          duration_years: number
          id: string
          program_code: string
          program_name: string
          specializations: Json | null
          typical_subjects: Json | null
          updated_at: string
        }
        Insert: {
          country: string
          created_at?: string
          degree_type: string
          description?: string | null
          duration_years: number
          id?: string
          program_code: string
          program_name: string
          specializations?: Json | null
          typical_subjects?: Json | null
          updated_at?: string
        }
        Update: {
          country?: string
          created_at?: string
          degree_type?: string
          description?: string | null
          duration_years?: number
          id?: string
          program_code?: string
          program_name?: string
          specializations?: Json | null
          typical_subjects?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      demo_sessions: {
        Row: {
          academic_level: string | null
          conversation_history: Json | null
          converted_to_user_id: string | null
          created_at: string | null
          id: string
          last_activity_at: string | null
          questions_asked: number | null
          session_id: string
          subject: string | null
          user_id: string | null
        }
        Insert: {
          academic_level?: string | null
          conversation_history?: Json | null
          converted_to_user_id?: string | null
          created_at?: string | null
          id?: string
          last_activity_at?: string | null
          questions_asked?: number | null
          session_id: string
          subject?: string | null
          user_id?: string | null
        }
        Update: {
          academic_level?: string | null
          conversation_history?: Json | null
          converted_to_user_id?: string | null
          created_at?: string | null
          id?: string
          last_activity_at?: string | null
          questions_asked?: number | null
          session_id?: string
          subject?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      dna_teaching_adaptations: {
        Row: {
          created_at: string
          example_phrase: string | null
          id: string
          is_active: boolean
          max_confidence: number
          min_confidence: number
          pattern_category: string
          pattern_id: number
          pattern_name: string
          priority: number
          prompt_modification: string
          teaching_strategy: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          example_phrase?: string | null
          id?: string
          is_active?: boolean
          max_confidence?: number
          min_confidence?: number
          pattern_category: string
          pattern_id: number
          pattern_name: string
          priority?: number
          prompt_modification: string
          teaching_strategy: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          example_phrase?: string | null
          id?: string
          is_active?: boolean
          max_confidence?: number
          min_confidence?: number
          pattern_category?: string
          pattern_id?: number
          pattern_name?: string
          priority?: number
          prompt_modification?: string
          teaching_strategy?: string
          updated_at?: string
        }
        Relationships: []
      }
      dna_update_events: {
        Row: {
          confidence_after: Json
          confidence_before: Json | null
          created_at: string
          event_data: Json | null
          event_source: string | null
          event_type: string
          id: string
          motivation_nudge: string | null
          patterns_changed: Json
          student_id: string
          subject: string | null
          teaching_strategy_used: string | null
          topic: string | null
        }
        Insert: {
          confidence_after?: Json
          confidence_before?: Json | null
          created_at?: string
          event_data?: Json | null
          event_source?: string | null
          event_type: string
          id?: string
          motivation_nudge?: string | null
          patterns_changed?: Json
          student_id: string
          subject?: string | null
          teaching_strategy_used?: string | null
          topic?: string | null
        }
        Update: {
          confidence_after?: Json
          confidence_before?: Json | null
          created_at?: string
          event_data?: Json | null
          event_source?: string | null
          event_type?: string
          id?: string
          motivation_nudge?: string | null
          patterns_changed?: Json
          student_id?: string
          subject?: string | null
          teaching_strategy_used?: string | null
          topic?: string | null
        }
        Relationships: []
      }
      drishti_dna_logs: {
        Row: {
          concept_tag: string
          confidence_after: number | null
          confidence_before: number | null
          created_at: string
          dna_point_id: number
          dna_point_name: string
          id: string
          mastery_score_change: number | null
          misconception_type: string | null
          scan_event_id: string
          student_id: string
        }
        Insert: {
          concept_tag: string
          confidence_after?: number | null
          confidence_before?: number | null
          created_at?: string
          dna_point_id: number
          dna_point_name: string
          id?: string
          mastery_score_change?: number | null
          misconception_type?: string | null
          scan_event_id: string
          student_id: string
        }
        Update: {
          concept_tag?: string
          confidence_after?: number | null
          confidence_before?: number | null
          created_at?: string
          dna_point_id?: number
          dna_point_name?: string
          id?: string
          mastery_score_change?: number | null
          misconception_type?: string | null
          scan_event_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "drishti_dna_logs_scan_event_id_fkey"
            columns: ["scan_event_id"]
            isOneToOne: false
            referencedRelation: "drishti_scan_events"
            referencedColumns: ["id"]
          },
        ]
      }
      drishti_scan_events: {
        Row: {
          batch_id: string | null
          chapter: string | null
          classroom_id: string | null
          concept_tag: string | null
          confidence: number | null
          correct_step_hint: string | null
          created_at: string
          error_severity: string | null
          error_step_index: number | null
          error_step_text: string | null
          id: string
          image_url: string
          is_correct: boolean | null
          mapped_dna_point_id: number | null
          mapped_dna_point_name: string | null
          processing_latency_ms: number | null
          session_id: string | null
          socratic_hint: string | null
          status: string
          student_id: string
          subject: string | null
          topic: string | null
          total_steps_detected: number | null
          transcription: string | null
          updated_at: string | null
          vlm_internal_solution: string | null
        }
        Insert: {
          batch_id?: string | null
          chapter?: string | null
          classroom_id?: string | null
          concept_tag?: string | null
          confidence?: number | null
          correct_step_hint?: string | null
          created_at?: string
          error_severity?: string | null
          error_step_index?: number | null
          error_step_text?: string | null
          id?: string
          image_url: string
          is_correct?: boolean | null
          mapped_dna_point_id?: number | null
          mapped_dna_point_name?: string | null
          processing_latency_ms?: number | null
          session_id?: string | null
          socratic_hint?: string | null
          status?: string
          student_id: string
          subject?: string | null
          topic?: string | null
          total_steps_detected?: number | null
          transcription?: string | null
          updated_at?: string | null
          vlm_internal_solution?: string | null
        }
        Update: {
          batch_id?: string | null
          chapter?: string | null
          classroom_id?: string | null
          concept_tag?: string | null
          confidence?: number | null
          correct_step_hint?: string | null
          created_at?: string
          error_severity?: string | null
          error_step_index?: number | null
          error_step_text?: string | null
          id?: string
          image_url?: string
          is_correct?: boolean | null
          mapped_dna_point_id?: number | null
          mapped_dna_point_name?: string | null
          processing_latency_ms?: number | null
          session_id?: string | null
          socratic_hint?: string | null
          status?: string
          student_id?: string
          subject?: string | null
          topic?: string | null
          total_steps_detected?: number | null
          transcription?: string | null
          updated_at?: string | null
          vlm_internal_solution?: string | null
        }
        Relationships: []
      }
      economic_data: {
        Row: {
          created_at: string | null
          data_type: string
          description: string
          id: string
          key_features: Json | null
          period: string | null
          related_policies: string[] | null
          source_citation: string
          source_organization: string
          title: string
          unit: string | null
          updated_at: string | null
          value: number | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
          year: number | null
        }
        Insert: {
          created_at?: string | null
          data_type: string
          description: string
          id?: string
          key_features?: Json | null
          period?: string | null
          related_policies?: string[] | null
          source_citation: string
          source_organization: string
          title: string
          unit?: string | null
          updated_at?: string | null
          value?: number | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          year?: number | null
        }
        Update: {
          created_at?: string | null
          data_type?: string
          description?: string
          id?: string
          key_features?: Json | null
          period?: string | null
          related_policies?: string[] | null
          source_citation?: string
          source_organization?: string
          title?: string
          unit?: string | null
          updated_at?: string | null
          value?: number | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          year?: number | null
        }
        Relationships: []
      }
      educoin_monthly_limits: {
        Row: {
          created_at: string
          earned_this_month: number
          id: string
          month_year: string
          redemptions_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          earned_this_month?: number
          id?: string
          month_year: string
          redemptions_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          earned_this_month?: number
          id?: string
          month_year?: string
          redemptions_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      educoin_redemptions: {
        Row: {
          coins_spent: number
          created_at: string
          delivered_at: string | null
          id: string
          status: string
          updated_at: string
          user_id: string
          voucher_brand: string
          voucher_category: string
          voucher_code: string | null
          voucher_value_inr: number
          wallet_id: string
        }
        Insert: {
          coins_spent: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id: string
          voucher_brand: string
          voucher_category: string
          voucher_code?: string | null
          voucher_value_inr: number
          wallet_id: string
        }
        Update: {
          coins_spent?: number
          created_at?: string
          delivered_at?: string | null
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
          voucher_brand?: string
          voucher_category?: string
          voucher_code?: string | null
          voucher_value_inr?: number
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "educoin_redemptions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "educoin_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      educoin_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string
          expires_at: string | null
          id: string
          is_expired: boolean
          source_id: string | null
          source_type: string
          transaction_type: string
          user_id: string
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description: string
          expires_at?: string | null
          id?: string
          is_expired?: boolean
          source_id?: string | null
          source_type: string
          transaction_type: string
          user_id: string
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          expires_at?: string | null
          id?: string
          is_expired?: boolean
          source_id?: string | null
          source_type?: string
          transaction_type?: string
          user_id?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "educoin_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "educoin_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      educoin_wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          lifetime_earned: number
          lifetime_redeemed: number
          monthly_earned: number
          monthly_earned_reset_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          lifetime_earned?: number
          lifetime_redeemed?: number
          monthly_earned?: number
          monthly_earned_reset_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          lifetime_earned?: number
          lifetime_redeemed?: number
          monthly_earned?: number
          monthly_earned_reset_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          created_at: string | null
          email_type: string
          error_message: string | null
          id: string
          recipient: string
          sent_at: string | null
          status: string
          subject: string
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email_type: string
          error_message?: string | null
          id?: string
          recipient: string
          sent_at?: string | null
          status: string
          subject: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email_type?: string
          error_message?: string | null
          id?: string
          recipient?: string
          sent_at?: string | null
          status?: string
          subject?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_preferences: {
        Row: {
          achievements: boolean | null
          created_at: string | null
          daily_reports: boolean | null
          id: string
          marketing: boolean | null
          updated_at: string | null
          user_id: string
          weekly_summary: boolean | null
        }
        Insert: {
          achievements?: boolean | null
          created_at?: string | null
          daily_reports?: boolean | null
          id?: string
          marketing?: boolean | null
          updated_at?: string | null
          user_id: string
          weekly_summary?: boolean | null
        }
        Update: {
          achievements?: boolean | null
          created_at?: string | null
          daily_reports?: boolean | null
          id?: string
          marketing?: boolean | null
          updated_at?: string | null
          user_id?: string
          weekly_summary?: boolean | null
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          action: string | null
          additional_context: Json | null
          component: string | null
          created_at: string
          error_message: string
          error_stack: string | null
          error_type: string
          id: string
          user_id: string | null
        }
        Insert: {
          action?: string | null
          additional_context?: Json | null
          component?: string | null
          created_at?: string
          error_message: string
          error_stack?: string | null
          error_type?: string
          id?: string
          user_id?: string | null
        }
        Update: {
          action?: string | null
          additional_context?: Json | null
          component?: string | null
          created_at?: string
          error_message?: string
          error_stack?: string | null
          error_type?: string
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      expert_profiles: {
        Row: {
          accuracy_rating: number | null
          created_at: string | null
          expert_name: string
          id: string
          qualification: string
          specialization: string[]
          total_reviews_completed: number | null
          updated_at: string | null
          user_id: string
          verification_status: string | null
          years_of_experience: number | null
        }
        Insert: {
          accuracy_rating?: number | null
          created_at?: string | null
          expert_name: string
          id?: string
          qualification: string
          specialization: string[]
          total_reviews_completed?: number | null
          updated_at?: string | null
          user_id: string
          verification_status?: string | null
          years_of_experience?: number | null
        }
        Update: {
          accuracy_rating?: number | null
          created_at?: string | null
          expert_name?: string
          id?: string
          qualification?: string
          specialization?: string[]
          total_reviews_completed?: number | null
          updated_at?: string | null
          user_id?: string
          verification_status?: string | null
          years_of_experience?: number | null
        }
        Relationships: []
      }
      fact_verification_log: {
        Row: {
          checked_at: string | null
          confidence_score: number | null
          fact_id: string
          fact_table: string
          id: string
          query_context: string | null
          student_id: string | null
          tutor_type: string | null
          verification_result: string | null
        }
        Insert: {
          checked_at?: string | null
          confidence_score?: number | null
          fact_id: string
          fact_table: string
          id?: string
          query_context?: string | null
          student_id?: string | null
          tutor_type?: string | null
          verification_result?: string | null
        }
        Update: {
          checked_at?: string | null
          confidence_score?: number | null
          fact_id?: string
          fact_table?: string
          id?: string
          query_context?: string | null
          student_id?: string | null
          tutor_type?: string | null
          verification_result?: string | null
        }
        Relationships: []
      }
      generated_diagrams: {
        Row: {
          caption: string | null
          created_at: string | null
          expires_at: string | null
          generation_time_ms: number | null
          grade_level: string | null
          id: string
          image_url: string
          labels: Json | null
          subject: string
          topic: string
          topic_hash: string
          usage_count: number | null
        }
        Insert: {
          caption?: string | null
          created_at?: string | null
          expires_at?: string | null
          generation_time_ms?: number | null
          grade_level?: string | null
          id?: string
          image_url: string
          labels?: Json | null
          subject: string
          topic: string
          topic_hash: string
          usage_count?: number | null
        }
        Update: {
          caption?: string | null
          created_at?: string | null
          expires_at?: string | null
          generation_time_ms?: number | null
          grade_level?: string | null
          id?: string
          image_url?: string
          labels?: Json | null
          subject?: string
          topic?: string
          topic_hash?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      grade_anomalies: {
        Row: {
          anomaly_type: string
          flagged_at: string
          grade_change: number
          grade_id: string | null
          id: string
          new_grade: number | null
          previous_grade: number | null
          requires_verification: boolean | null
          resolved_at: string | null
          severity: string
          status: string | null
          student_id: string
          subject: string
          verification_notes: string | null
          verified_by: string | null
          z_score: number
        }
        Insert: {
          anomaly_type: string
          flagged_at?: string
          grade_change: number
          grade_id?: string | null
          id?: string
          new_grade?: number | null
          previous_grade?: number | null
          requires_verification?: boolean | null
          resolved_at?: string | null
          severity: string
          status?: string | null
          student_id: string
          subject: string
          verification_notes?: string | null
          verified_by?: string | null
          z_score: number
        }
        Update: {
          anomaly_type?: string
          flagged_at?: string
          grade_change?: number
          grade_id?: string | null
          id?: string
          new_grade?: number | null
          previous_grade?: number | null
          requires_verification?: boolean | null
          resolved_at?: string | null
          severity?: string
          status?: string | null
          student_id?: string
          subject?: string
          verification_notes?: string | null
          verified_by?: string | null
          z_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "grade_anomalies_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "student_grades"
            referencedColumns: ["id"]
          },
        ]
      }
      grade_predictions: {
        Row: {
          based_on_metrics: Json | null
          baseline_grade: number | null
          confidence_score: number | null
          created_at: string | null
          id: string
          predicted_grade: number
          predicted_improvement: number | null
          prediction_date: string | null
          student_id: string
          subject: string
        }
        Insert: {
          based_on_metrics?: Json | null
          baseline_grade?: number | null
          confidence_score?: number | null
          created_at?: string | null
          id?: string
          predicted_grade: number
          predicted_improvement?: number | null
          prediction_date?: string | null
          student_id: string
          subject: string
        }
        Update: {
          based_on_metrics?: Json | null
          baseline_grade?: number | null
          confidence_score?: number | null
          created_at?: string | null
          id?: string
          predicted_grade?: number
          predicted_improvement?: number | null
          prediction_date?: string | null
          student_id?: string
          subject?: string
        }
        Relationships: []
      }
      hint_generations: {
        Row: {
          created_at: string | null
          difficulty: string | null
          hints_generated: Json
          id: string
          language: string | null
          question_text: string
          student_id: string
          subject: string
          topic: string | null
        }
        Insert: {
          created_at?: string | null
          difficulty?: string | null
          hints_generated: Json
          id?: string
          language?: string | null
          question_text: string
          student_id: string
          subject: string
          topic?: string | null
        }
        Update: {
          created_at?: string | null
          difficulty?: string | null
          hints_generated?: Json
          id?: string
          language?: string | null
          question_text?: string
          student_id?: string
          subject?: string
          topic?: string | null
        }
        Relationships: []
      }
      hints: {
        Row: {
          hint_text: string
          id: string
          level: number
          question_id: string
          revealed_at: string
        }
        Insert: {
          hint_text: string
          id?: string
          level: number
          question_id: string
          revealed_at?: string
        }
        Update: {
          hint_text?: string
          id?: string
          level?: number
          question_id?: string
          revealed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hints_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      historical_facts: {
        Row: {
          created_at: string | null
          description: string
          event_date: string
          event_name: string
          event_type: string
          event_year: number
          id: string
          key_figures: string[] | null
          location: string | null
          related_events: string[] | null
          significance: string
          source_citation: string
          updated_at: string | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          created_at?: string | null
          description: string
          event_date: string
          event_name: string
          event_type: string
          event_year: number
          id?: string
          key_figures?: string[] | null
          location?: string | null
          related_events?: string[] | null
          significance: string
          source_citation: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string
          event_date?: string
          event_name?: string
          event_type?: string
          event_year?: number
          id?: string
          key_figures?: string[] | null
          location?: string | null
          related_events?: string[] | null
          significance?: string
          source_citation?: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      homework_assignments: {
        Row: {
          allow_ai_tutor: boolean
          chapter_name: string | null
          classroom_id: string
          created_at: string
          description: string
          due_date: string
          id: string
          instructions: string | null
          is_active: boolean
          max_marks: number
          questions: Json | null
          reference_id: string | null
          subject: string
          submission_mode: string
          teacher_id: string
          title: string
          topic: string | null
        }
        Insert: {
          allow_ai_tutor?: boolean
          chapter_name?: string | null
          classroom_id: string
          created_at?: string
          description: string
          due_date: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          max_marks?: number
          questions?: Json | null
          reference_id?: string | null
          subject: string
          submission_mode?: string
          teacher_id: string
          title: string
          topic?: string | null
        }
        Update: {
          allow_ai_tutor?: boolean
          chapter_name?: string | null
          classroom_id?: string
          created_at?: string
          description?: string
          due_date?: string
          id?: string
          instructions?: string | null
          is_active?: boolean
          max_marks?: number
          questions?: Json | null
          reference_id?: string | null
          subject?: string
          submission_mode?: string
          teacher_id?: string
          title?: string
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_assignments_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_assignments_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_drafts: {
        Row: {
          chapter_name: string | null
          classroom_id: string
          collaborators: Json | null
          created_at: string
          created_by: string
          description: string | null
          difficulty: string | null
          id: string
          instructions: string | null
          questions: Json | null
          reference_id: string | null
          status: string
          subject: string
          title: string | null
          updated_at: string
        }
        Insert: {
          chapter_name?: string | null
          classroom_id: string
          collaborators?: Json | null
          created_at?: string
          created_by: string
          description?: string | null
          difficulty?: string | null
          id?: string
          instructions?: string | null
          questions?: Json | null
          reference_id?: string | null
          status?: string
          subject: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          chapter_name?: string | null
          classroom_id?: string
          collaborators?: Json | null
          created_at?: string
          created_by?: string
          description?: string | null
          difficulty?: string | null
          id?: string
          instructions?: string | null
          questions?: Json | null
          reference_id?: string | null
          status?: string
          subject?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_drafts_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_drafts_reference_id_fkey"
            columns: ["reference_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_plagiarism_checks: {
        Row: {
          completed_at: string | null
          created_at: string
          flagged_pairs: number | null
          homework_id: string
          id: string
          initiated_by: string
          results: Json | null
          status: string
          total_submissions_checked: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          flagged_pairs?: number | null
          homework_id: string
          id?: string
          initiated_by: string
          results?: Json | null
          status?: string
          total_submissions_checked?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          flagged_pairs?: number | null
          homework_id?: string
          id?: string
          initiated_by?: string
          results?: Json | null
          status?: string
          total_submissions_checked?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_plagiarism_checks_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_question_bank: {
        Row: {
          chapter_name: string | null
          correct_answer: string | null
          created_at: string
          difficulty: string | null
          id: string
          institute_id: string | null
          marks: number
          options: Json | null
          question_text: string
          subject: string
          tags: string[] | null
          teacher_id: string
          times_used: number
          topic: string | null
          type: string
        }
        Insert: {
          chapter_name?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          id?: string
          institute_id?: string | null
          marks?: number
          options?: Json | null
          question_text: string
          subject: string
          tags?: string[] | null
          teacher_id: string
          times_used?: number
          topic?: string | null
          type?: string
        }
        Update: {
          chapter_name?: string | null
          correct_answer?: string | null
          created_at?: string
          difficulty?: string | null
          id?: string
          institute_id?: string | null
          marks?: number
          options?: Json | null
          question_text?: string
          subject?: string
          tags?: string[] | null
          teacher_id?: string
          times_used?: number
          topic?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_question_bank_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_question_bank_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_member_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homework_question_bank_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_public_info"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          ai_feedback: string | null
          ai_grade: number | null
          ai_graded_at: string | null
          ai_help_count: number | null
          ai_help_topics: Json | null
          answer_text: string | null
          focus_loss_count: number | null
          homework_id: string
          id: string
          paper_image_urls: Json | null
          paste_count: number | null
          started_at: string | null
          status: string
          student_id: string
          submission_type: string
          submitted_at: string
          teacher_override_grade: number | null
          teacher_remarks: string | null
          time_spent_seconds: number | null
          word_count: number | null
        }
        Insert: {
          ai_feedback?: string | null
          ai_grade?: number | null
          ai_graded_at?: string | null
          ai_help_count?: number | null
          ai_help_topics?: Json | null
          answer_text?: string | null
          focus_loss_count?: number | null
          homework_id: string
          id?: string
          paper_image_urls?: Json | null
          paste_count?: number | null
          started_at?: string | null
          status?: string
          student_id: string
          submission_type?: string
          submitted_at?: string
          teacher_override_grade?: number | null
          teacher_remarks?: string | null
          time_spent_seconds?: number | null
          word_count?: number | null
        }
        Update: {
          ai_feedback?: string | null
          ai_grade?: number | null
          ai_graded_at?: string | null
          ai_help_count?: number | null
          ai_help_topics?: Json | null
          answer_text?: string | null
          focus_loss_count?: number | null
          homework_id?: string
          id?: string
          paper_image_urls?: Json | null
          paste_count?: number | null
          started_at?: string | null
          status?: string
          student_id?: string
          submission_type?: string
          submitted_at?: string
          teacher_override_grade?: number | null
          teacher_remarks?: string | null
          time_spent_seconds?: number | null
          word_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_homework_id_fkey"
            columns: ["homework_id"]
            isOneToOne: false
            referencedRelation: "homework_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      impact_analytics: {
        Row: {
          actual_grade_improvement: number | null
          baseline_grade: number | null
          created_at: string | null
          current_predicted_grade: number | null
          engagement_consistency: number | null
          id: string
          last_updated: string | null
          platform_hours: number | null
          student_id: string
          subject: string
          test_pass_rate: number | null
          topics_mastered: number | null
          weak_areas_cleared: number | null
        }
        Insert: {
          actual_grade_improvement?: number | null
          baseline_grade?: number | null
          created_at?: string | null
          current_predicted_grade?: number | null
          engagement_consistency?: number | null
          id?: string
          last_updated?: string | null
          platform_hours?: number | null
          student_id: string
          subject: string
          test_pass_rate?: number | null
          topics_mastered?: number | null
          weak_areas_cleared?: number | null
        }
        Update: {
          actual_grade_improvement?: number | null
          baseline_grade?: number | null
          created_at?: string | null
          current_predicted_grade?: number | null
          engagement_consistency?: number | null
          id?: string
          last_updated?: string | null
          platform_hours?: number | null
          student_id?: string
          subject?: string
          test_pass_rate?: number | null
          topics_mastered?: number | null
          weak_areas_cleared?: number | null
        }
        Relationships: []
      }
      institute_members: {
        Row: {
          id: string
          institute_id: string
          is_active: boolean
          joined_at: string
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          institute_id: string
          is_active?: boolean
          joined_at?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          institute_id?: string
          is_active?: boolean
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "institute_members_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institute_members_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_member_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "institute_members_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes_public_info"
            referencedColumns: ["id"]
          },
        ]
      }
      institutes: {
        Row: {
          address: string | null
          board_affiliation: string | null
          city: string | null
          contact_email: string
          contact_phone: string | null
          created_at: string
          id: string
          institute_type: string
          is_active: boolean
          name: string
          owner_user_id: string
          state: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          board_affiliation?: string | null
          city?: string | null
          contact_email: string
          contact_phone?: string | null
          created_at?: string
          id?: string
          institute_type: string
          is_active?: boolean
          name: string
          owner_user_id: string
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          board_affiliation?: string | null
          city?: string | null
          contact_email?: string
          contact_phone?: string | null
          created_at?: string
          id?: string
          institute_type?: string
          is_active?: boolean
          name?: string
          owner_user_id?: string
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      international_curricula: {
        Row: {
          country: string
          created_at: string
          description: string | null
          education_level: string
          grade_equivalent: Json | null
          grade_range: string | null
          id: string
          subjects: Json | null
          system_name: string
          updated_at: string
        }
        Insert: {
          country: string
          created_at?: string
          description?: string | null
          education_level?: string
          grade_equivalent?: Json | null
          grade_range?: string | null
          id?: string
          subjects?: Json | null
          system_name: string
          updated_at?: string
        }
        Update: {
          country?: string
          created_at?: string
          description?: string | null
          education_level?: string
          grade_equivalent?: Json | null
          grade_range?: string | null
          id?: string
          subjects?: Json | null
          system_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      learning_paths: {
        Row: {
          concepts_covered: string[] | null
          concepts_mastered: string[] | null
          concepts_struggling: string[] | null
          created_at: string
          current_topic: string | null
          id: string
          last_activity_at: string | null
          overall_progress_percentage: number | null
          practice_problems_completed: number | null
          questions_asked: number | null
          student_id: string
          subject: string
          topics_completed: string[] | null
          topics_in_progress: string[] | null
          total_teaching_time_minutes: number | null
          updated_at: string
        }
        Insert: {
          concepts_covered?: string[] | null
          concepts_mastered?: string[] | null
          concepts_struggling?: string[] | null
          created_at?: string
          current_topic?: string | null
          id?: string
          last_activity_at?: string | null
          overall_progress_percentage?: number | null
          practice_problems_completed?: number | null
          questions_asked?: number | null
          student_id: string
          subject: string
          topics_completed?: string[] | null
          topics_in_progress?: string[] | null
          total_teaching_time_minutes?: number | null
          updated_at?: string
        }
        Update: {
          concepts_covered?: string[] | null
          concepts_mastered?: string[] | null
          concepts_struggling?: string[] | null
          created_at?: string
          current_topic?: string | null
          id?: string
          last_activity_at?: string | null
          overall_progress_percentage?: number | null
          practice_problems_completed?: number | null
          questions_asked?: number | null
          student_id?: string
          subject?: string
          topics_completed?: string[] | null
          topics_in_progress?: string[] | null
          total_teaching_time_minutes?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      learning_timeline: {
        Row: {
          chapters: Json
          created_at: string
          current_chapter: number | null
          current_chapter_index: number
          exam_date: string
          id: string
          student_id: string
          subject: string
          textbook_index_id: string
          updated_at: string
        }
        Insert: {
          chapters?: Json
          created_at?: string
          current_chapter?: number | null
          current_chapter_index?: number
          exam_date: string
          id?: string
          student_id: string
          subject: string
          textbook_index_id: string
          updated_at?: string
        }
        Update: {
          chapters?: Json
          created_at?: string
          current_chapter?: number | null
          current_chapter_index?: number
          exam_date?: string
          id?: string
          student_id?: string
          subject?: string
          textbook_index_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_timeline_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_timeline_textbook_index_id_fkey"
            columns: ["textbook_index_id"]
            isOneToOne: false
            referencedRelation: "textbook_indices"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_velocity: {
        Row: {
          avg_mastery_score: number | null
          consistency_score: number | null
          created_at: string
          id: string
          improvement_rate: number | null
          mastery_tests_passed: number | null
          mastery_tests_taken: number | null
          questions_attempted: number | null
          questions_correct: number | null
          student_id: string
          subject: string
          time_spent_minutes: number | null
          topics_completed: number | null
          topics_started: number | null
          velocity_score: number | null
          week_start_date: string
        }
        Insert: {
          avg_mastery_score?: number | null
          consistency_score?: number | null
          created_at?: string
          id?: string
          improvement_rate?: number | null
          mastery_tests_passed?: number | null
          mastery_tests_taken?: number | null
          questions_attempted?: number | null
          questions_correct?: number | null
          student_id: string
          subject: string
          time_spent_minutes?: number | null
          topics_completed?: number | null
          topics_started?: number | null
          velocity_score?: number | null
          week_start_date: string
        }
        Update: {
          avg_mastery_score?: number | null
          consistency_score?: number | null
          created_at?: string
          id?: string
          improvement_rate?: number | null
          mastery_tests_passed?: number | null
          mastery_tests_taken?: number | null
          questions_attempted?: number | null
          questions_correct?: number | null
          student_id?: string
          subject?: string
          time_spent_minutes?: number | null
          topics_completed?: number | null
          topics_started?: number | null
          velocity_score?: number | null
          week_start_date?: string
        }
        Relationships: []
      }
      learning_velocity_reports: {
        Row: {
          actual_improvement: number | null
          avg_mastery_time_minutes: number | null
          created_at: string | null
          engagement_metrics: Json | null
          id: string
          predicted_improvement: number | null
          questions_asked: number | null
          report_month: string
          student_id: string
          subjects_data: Json | null
          topics_mastered: number | null
          weak_areas_cleared: number | null
        }
        Insert: {
          actual_improvement?: number | null
          avg_mastery_time_minutes?: number | null
          created_at?: string | null
          engagement_metrics?: Json | null
          id?: string
          predicted_improvement?: number | null
          questions_asked?: number | null
          report_month: string
          student_id: string
          subjects_data?: Json | null
          topics_mastered?: number | null
          weak_areas_cleared?: number | null
        }
        Update: {
          actual_improvement?: number | null
          avg_mastery_time_minutes?: number | null
          created_at?: string | null
          engagement_metrics?: Json | null
          id?: string
          predicted_improvement?: number | null
          questions_asked?: number | null
          report_month?: string
          student_id?: string
          subjects_data?: Json | null
          topics_mastered?: number | null
          weak_areas_cleared?: number | null
        }
        Relationships: []
      }
      mastery_question_responses: {
        Row: {
          ai_feedback: string | null
          answered_at: string | null
          created_at: string | null
          difficulty: string | null
          id: string
          is_correct: boolean
          question_id: string
          question_text: string
          student_answer: string
          student_id: string
          test_session_id: string
        }
        Insert: {
          ai_feedback?: string | null
          answered_at?: string | null
          created_at?: string | null
          difficulty?: string | null
          id?: string
          is_correct: boolean
          question_id: string
          question_text: string
          student_answer: string
          student_id: string
          test_session_id: string
        }
        Update: {
          ai_feedback?: string | null
          answered_at?: string | null
          created_at?: string | null
          difficulty?: string | null
          id?: string
          is_correct?: boolean
          question_id?: string
          question_text?: string
          student_answer?: string
          student_id?: string
          test_session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastery_question_responses_test_session_id_fkey"
            columns: ["test_session_id"]
            isOneToOne: false
            referencedRelation: "mastery_test_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      mastery_test_sessions: {
        Row: {
          auto_submitted_count: number | null
          chapter_index: number | null
          completed_at: string | null
          correct_answers: number | null
          created_at: string | null
          flag_reason: string | null
          flagged_at: string | null
          id: string
          integrity_flags: Json | null
          integrity_score: number | null
          is_flagged: boolean | null
          questions_answered: number | null
          questions_data: Json
          score: number | null
          started_at: string | null
          status: string | null
          student_id: string
          student_textbook_id: string | null
          subject: string
          topic: string
          topic_index: number | null
          topic_mastery_id: string | null
          total_questions: number
        }
        Insert: {
          auto_submitted_count?: number | null
          chapter_index?: number | null
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          flag_reason?: string | null
          flagged_at?: string | null
          id?: string
          integrity_flags?: Json | null
          integrity_score?: number | null
          is_flagged?: boolean | null
          questions_answered?: number | null
          questions_data?: Json
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_id: string
          student_textbook_id?: string | null
          subject: string
          topic: string
          topic_index?: number | null
          topic_mastery_id?: string | null
          total_questions?: number
        }
        Update: {
          auto_submitted_count?: number | null
          chapter_index?: number | null
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          flag_reason?: string | null
          flagged_at?: string | null
          id?: string
          integrity_flags?: Json | null
          integrity_score?: number | null
          is_flagged?: boolean | null
          questions_answered?: number | null
          questions_data?: Json
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_id?: string
          student_textbook_id?: string | null
          subject?: string
          topic?: string
          topic_index?: number | null
          topic_mastery_id?: string | null
          total_questions?: number
        }
        Relationships: [
          {
            foreignKeyName: "mastery_test_sessions_student_textbook_id_fkey"
            columns: ["student_textbook_id"]
            isOneToOne: false
            referencedRelation: "student_textbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastery_test_sessions_topic_mastery_id_fkey"
            columns: ["topic_mastery_id"]
            isOneToOne: false
            referencedRelation: "topic_mastery"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_link_requests: {
        Row: {
          created_at: string
          id: string
          parent_id: string
          resolved_at: string | null
          status: string
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          parent_id: string
          resolved_at?: string | null
          status?: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          parent_id?: string
          resolved_at?: string | null
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_link_requests_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_link_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_students: {
        Row: {
          created_at: string
          id: string
          parent_id: string
          student_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          parent_id: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          parent_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_students_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_students_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          currency: string
          gateway_order_id: string | null
          gateway_payment_id: string | null
          id: string
          payment_gateway: string
          status: string
          subscription_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          id?: string
          payment_gateway: string
          status: string
          subscription_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          id?: string
          payment_gateway?: string
          status?: string
          subscription_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_consistency: {
        Row: {
          consistency_rating: string | null
          created_at: string
          id: string
          mean_score: number
          performance_trend: string | null
          period_end: string
          period_start: string
          scores_data: Json
          standard_deviation: number
          student_id: string
          subject: string
          time_period: string
          variance: number
        }
        Insert: {
          consistency_rating?: string | null
          created_at?: string
          id?: string
          mean_score: number
          performance_trend?: string | null
          period_end: string
          period_start: string
          scores_data: Json
          standard_deviation: number
          student_id: string
          subject: string
          time_period: string
          variance: number
        }
        Update: {
          consistency_rating?: string | null
          created_at?: string
          id?: string
          mean_score?: number
          performance_trend?: string | null
          period_end?: string
          period_start?: string
          scores_data?: Json
          standard_deviation?: number
          student_id?: string
          subject?: string
          time_period?: string
          variance?: number
        }
        Relationships: []
      }
      practice_question_sets: {
        Row: {
          completed: boolean | null
          created_at: string | null
          difficulty: string | null
          id: string
          language: string | null
          metadata: Json | null
          questions: Json
          score: number | null
          student_id: string
          subject: string
          topic: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string | null
          difficulty?: string | null
          id?: string
          language?: string | null
          metadata?: Json | null
          questions: Json
          score?: number | null
          student_id: string
          subject: string
          topic: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string | null
          difficulty?: string | null
          id?: string
          language?: string | null
          metadata?: Json | null
          questions?: Json
          score?: number | null
          student_id?: string
          subject?: string
          topic?: string
        }
        Relationships: []
      }
      practice_questions: {
        Row: {
          answered_at: string | null
          created_at: string | null
          difficulty: string
          id: string
          is_correct: boolean | null
          question_id: string | null
          question_text: string
          session_id: string
          student_answer: string | null
          time_spent_seconds: number | null
          topic: string | null
        }
        Insert: {
          answered_at?: string | null
          created_at?: string | null
          difficulty: string
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          question_text: string
          session_id: string
          student_answer?: string | null
          time_spent_seconds?: number | null
          topic?: string | null
        }
        Update: {
          answered_at?: string | null
          created_at?: string | null
          difficulty?: string
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          question_text?: string
          session_id?: string
          student_answer?: string | null
          time_spent_seconds?: number | null
          topic?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "practice_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practice_questions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "practice_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      practice_sessions: {
        Row: {
          academic_level: string
          completed_at: string | null
          created_at: string | null
          duration_minutes: number
          exam_type: string | null
          hint_penalty_percentage: number | null
          hints_allowed: boolean | null
          id: string
          mode: string | null
          questions_count: number
          score: number | null
          started_at: string | null
          status: string
          student_id: string
          subject: string
          total_questions: number | null
        }
        Insert: {
          academic_level: string
          completed_at?: string | null
          created_at?: string | null
          duration_minutes?: number
          exam_type?: string | null
          hint_penalty_percentage?: number | null
          hints_allowed?: boolean | null
          id?: string
          mode?: string | null
          questions_count?: number
          score?: number | null
          started_at?: string | null
          status?: string
          student_id: string
          subject: string
          total_questions?: number | null
        }
        Update: {
          academic_level?: string
          completed_at?: string | null
          created_at?: string | null
          duration_minutes?: number
          exam_type?: string | null
          hint_penalty_percentage?: number | null
          hints_allowed?: boolean | null
          id?: string
          mode?: string | null
          questions_count?: number
          score?: number | null
          started_at?: string | null
          status?: string
          student_id?: string
          subject?: string
          total_questions?: number | null
        }
        Relationships: []
      }
      prediction_accuracy: {
        Row: {
          actual_grade: number | null
          created_at: string
          data_points_count: number | null
          data_quality_score: number | null
          days_of_data: number | null
          id: string
          predicted_grade: number
          prediction_error: number | null
          prediction_id: string | null
          student_id: string
          subject: string
          validated_at: string | null
        }
        Insert: {
          actual_grade?: number | null
          created_at?: string
          data_points_count?: number | null
          data_quality_score?: number | null
          days_of_data?: number | null
          id?: string
          predicted_grade: number
          prediction_error?: number | null
          prediction_id?: string | null
          student_id: string
          subject: string
          validated_at?: string | null
        }
        Update: {
          actual_grade?: number | null
          created_at?: string
          data_points_count?: number | null
          data_quality_score?: number | null
          days_of_data?: number | null
          id?: string
          predicted_grade?: number
          prediction_error?: number | null
          prediction_id?: string | null
          student_id?: string
          subject?: string
          validated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prediction_accuracy_prediction_id_fkey"
            columns: ["prediction_id"]
            isOneToOne: false
            referencedRelation: "grade_predictions"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_model_weights: {
        Row: {
          created_at: string | null
          education_level: string
          engagement_weight: number
          id: string
          last_trained: string | null
          mae: number | null
          mastery_weight: number
          r_squared: number | null
          rmse: number | null
          sample_size: number
          subject: string
          test_weight: number
        }
        Insert: {
          created_at?: string | null
          education_level: string
          engagement_weight: number
          id?: string
          last_trained?: string | null
          mae?: number | null
          mastery_weight: number
          r_squared?: number | null
          rmse?: number | null
          sample_size?: number
          subject: string
          test_weight: number
        }
        Update: {
          created_at?: string | null
          education_level?: string
          engagement_weight?: number
          id?: string
          last_trained?: string | null
          mae?: number | null
          mastery_weight?: number
          r_squared?: number | null
          rmse?: number | null
          sample_size?: number
          subject?: string
          test_weight?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string | null
          country: string | null
          created_at: string
          curriculum_type: string | null
          degree_program: string | null
          education_level: string | null
          education_system: string | null
          email: string
          exam_prep_stage: string | null
          full_name: string
          grade: number | null
          id: string
          medium: string | null
          onboarding_completed: boolean | null
          preferred_currency: string | null
          preferred_language: string | null
          preferred_services: string[] | null
          referral_bonus_claimed: boolean | null
          referred_by_code: string | null
          role: Database["public"]["Enums"]["app_role"]
          specialization: string | null
          state: string | null
          target_exam_year: number | null
          university: string | null
          updated_at: string
          year_of_study: number | null
        }
        Insert: {
          account_type?: string | null
          country?: string | null
          created_at?: string
          curriculum_type?: string | null
          degree_program?: string | null
          education_level?: string | null
          education_system?: string | null
          email: string
          exam_prep_stage?: string | null
          full_name: string
          grade?: number | null
          id: string
          medium?: string | null
          onboarding_completed?: boolean | null
          preferred_currency?: string | null
          preferred_language?: string | null
          preferred_services?: string[] | null
          referral_bonus_claimed?: boolean | null
          referred_by_code?: string | null
          role: Database["public"]["Enums"]["app_role"]
          specialization?: string | null
          state?: string | null
          target_exam_year?: number | null
          university?: string | null
          updated_at?: string
          year_of_study?: number | null
        }
        Update: {
          account_type?: string | null
          country?: string | null
          created_at?: string
          curriculum_type?: string | null
          degree_program?: string | null
          education_level?: string | null
          education_system?: string | null
          email?: string
          exam_prep_stage?: string | null
          full_name?: string
          grade?: number | null
          id?: string
          medium?: string | null
          onboarding_completed?: boolean | null
          preferred_currency?: string | null
          preferred_language?: string | null
          preferred_services?: string[] | null
          referral_bonus_claimed?: boolean | null
          referred_by_code?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          specialization?: string | null
          state?: string | null
          target_exam_year?: number | null
          university?: string | null
          updated_at?: string
          year_of_study?: number | null
        }
        Relationships: []
      }
      question_attempts: {
        Row: {
          answered_at: string | null
          base_score: number | null
          created_at: string
          final_score: number | null
          hint_penalty: number | null
          hints_used_count: number | null
          id: string
          is_correct: boolean | null
          question_id: string | null
          session_id: string | null
          student_answer: string | null
          student_id: string
          time_taken_seconds: number | null
        }
        Insert: {
          answered_at?: string | null
          base_score?: number | null
          created_at?: string
          final_score?: number | null
          hint_penalty?: number | null
          hints_used_count?: number | null
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          session_id?: string | null
          student_answer?: string | null
          student_id: string
          time_taken_seconds?: number | null
        }
        Update: {
          answered_at?: string | null
          base_score?: number | null
          created_at?: string
          final_score?: number | null
          hint_penalty?: number | null
          hints_used_count?: number | null
          id?: string
          is_correct?: boolean | null
          question_id?: string | null
          session_id?: string | null
          student_answer?: string | null
          student_id?: string
          time_taken_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "question_attempts_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "question_attempts_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "practice_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          academic_level: string | null
          created_at: string
          detected_topic: string | null
          difficulty_level: string | null
          exam_type: string | null
          hints_used: number
          id: string
          image_url: string | null
          question_text: string | null
          status: string
          student_id: string
          subject: string
          tutor_type: string | null
        }
        Insert: {
          academic_level?: string | null
          created_at?: string
          detected_topic?: string | null
          difficulty_level?: string | null
          exam_type?: string | null
          hints_used?: number
          id?: string
          image_url?: string | null
          question_text?: string | null
          status?: string
          student_id: string
          subject: string
          tutor_type?: string | null
        }
        Update: {
          academic_level?: string | null
          created_at?: string
          detected_topic?: string | null
          difficulty_level?: string | null
          exam_type?: string | null
          hints_used?: number
          id?: string
          image_url?: string | null
          question_text?: string | null
          status?: string
          student_id?: string
          subject?: string
          tutor_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          created_at: string | null
          endpoint: string
          id: string
          request_count: number | null
          user_id: string | null
          window_start: string | null
        }
        Insert: {
          created_at?: string | null
          endpoint: string
          id?: string
          request_count?: number | null
          user_id?: string | null
          window_start?: string | null
        }
        Update: {
          created_at?: string | null
          endpoint?: string
          id?: string
          request_count?: number | null
          user_id?: string | null
          window_start?: string | null
        }
        Relationships: []
      }
      real_world_examples: {
        Row: {
          academic_level: string
          context: string
          created_at: string | null
          difficulty: string
          example_description: string
          example_title: string
          id: string
          subject: string
          tags: string[] | null
          topic: string
        }
        Insert: {
          academic_level: string
          context: string
          created_at?: string | null
          difficulty: string
          example_description: string
          example_title: string
          id?: string
          subject: string
          tags?: string[] | null
          topic: string
        }
        Update: {
          academic_level?: string
          context?: string
          created_at?: string | null
          difficulty?: string
          example_description?: string
          example_title?: string
          id?: string
          subject?: string
          tags?: string[] | null
          topic?: string
        }
        Relationships: []
      }
      realworld_examples_log: {
        Row: {
          concept: string
          country: string | null
          created_at: string | null
          examples_generated: Json
          helpful_rating: number | null
          id: string
          language: string | null
          student_id: string
          subject: string
        }
        Insert: {
          concept: string
          country?: string | null
          created_at?: string | null
          examples_generated: Json
          helpful_rating?: number | null
          id?: string
          language?: string | null
          student_id: string
          subject: string
        }
        Update: {
          concept?: string
          country?: string | null
          created_at?: string | null
          examples_generated?: Json
          helpful_rating?: number | null
          id?: string
          language?: string | null
          student_id?: string
          subject?: string
        }
        Relationships: []
      }
      reference_chapter_topics: {
        Row: {
          ai_tutor_function: string | null
          chapter_index: number
          chapter_title: string
          created_at: string | null
          difficulty_level: string | null
          estimated_hours: number | null
          id: string
          learning_objectives: Json | null
          prerequisite_topics: string[] | null
          reference_textbook_id: string | null
          sub_topics: Json | null
          topic_index: number
          topic_name: string
          updated_at: string | null
        }
        Insert: {
          ai_tutor_function?: string | null
          chapter_index: number
          chapter_title: string
          created_at?: string | null
          difficulty_level?: string | null
          estimated_hours?: number | null
          id?: string
          learning_objectives?: Json | null
          prerequisite_topics?: string[] | null
          reference_textbook_id?: string | null
          sub_topics?: Json | null
          topic_index: number
          topic_name: string
          updated_at?: string | null
        }
        Update: {
          ai_tutor_function?: string | null
          chapter_index?: number
          chapter_title?: string
          created_at?: string | null
          difficulty_level?: string | null
          estimated_hours?: number | null
          id?: string
          learning_objectives?: Json | null
          prerequisite_topics?: string[] | null
          reference_textbook_id?: string | null
          sub_topics?: Json | null
          topic_index?: number
          topic_name?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reference_chapter_topics_reference_textbook_id_fkey"
            columns: ["reference_textbook_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          bonus_questions_earned: number | null
          code: string
          created_at: string | null
          id: string
          total_referrals: number | null
          user_id: string
        }
        Insert: {
          bonus_questions_earned?: number | null
          code: string
          created_at?: string | null
          id?: string
          total_referrals?: number | null
          user_id: string
        }
        Update: {
          bonus_questions_earned?: number | null
          code?: string
          created_at?: string | null
          id?: string
          total_referrals?: number | null
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          bonus_awarded: boolean | null
          created_at: string | null
          id: string
          referral_code: string
          referred_user_id: string
          referrer_id: string
        }
        Insert: {
          bonus_awarded?: boolean | null
          created_at?: string | null
          id?: string
          referral_code: string
          referred_user_id: string
          referrer_id: string
        }
        Update: {
          bonus_awarded?: boolean | null
          created_at?: string | null
          id?: string
          referral_code?: string
          referred_user_id?: string
          referrer_id?: string
        }
        Relationships: []
      }
      review_history: {
        Row: {
          id: string
          interval_after: number
          interval_before: number
          performance_rating: number
          reviewed_at: string
          schedule_id: string
          student_id: string
        }
        Insert: {
          id?: string
          interval_after: number
          interval_before: number
          performance_rating: number
          reviewed_at?: string
          schedule_id: string
          student_id: string
        }
        Update: {
          id?: string
          interval_after?: number
          interval_before?: number
          performance_rating?: number
          reviewed_at?: string
          schedule_id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_history_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "spaced_repetition_schedule"
            referencedColumns: ["id"]
          },
        ]
      }
      spaced_repetition_schedule: {
        Row: {
          created_at: string
          current_interval_days: number
          ease_factor: number
          id: string
          is_active: boolean
          last_reviewed_at: string | null
          next_review_date: string
          review_count: number
          streak: number
          student_id: string
          subject: string
          topic: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_interval_days?: number
          ease_factor?: number
          id?: string
          is_active?: boolean
          last_reviewed_at?: string | null
          next_review_date: string
          review_count?: number
          streak?: number
          student_id: string
          subject: string
          topic: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_interval_days?: number
          ease_factor?: number
          id?: string
          is_active?: boolean
          last_reviewed_at?: string | null
          next_review_date?: string
          review_count?: number
          streak?: number
          student_id?: string
          subject?: string
          topic?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_grades: {
        Row: {
          created_at: string | null
          document_url: string | null
          exam_date: string | null
          grade_type: string
          id: string
          marks_obtained: number
          max_marks: number
          notes: string | null
          percentage: number | null
          student_id: string
          subject: string
          updated_at: string | null
          upload_date: string | null
          verified_status: string | null
        }
        Insert: {
          created_at?: string | null
          document_url?: string | null
          exam_date?: string | null
          grade_type: string
          id?: string
          marks_obtained: number
          max_marks: number
          notes?: string | null
          percentage?: number | null
          student_id: string
          subject: string
          updated_at?: string | null
          upload_date?: string | null
          verified_status?: string | null
        }
        Update: {
          created_at?: string | null
          document_url?: string | null
          exam_date?: string | null
          grade_type?: string
          id?: string
          marks_obtained?: number
          max_marks?: number
          notes?: string | null
          percentage?: number | null
          student_id?: string
          subject?: string
          updated_at?: string | null
          upload_date?: string | null
          verified_status?: string | null
        }
        Relationships: []
      }
      student_handwriting_profiles: {
        Row: {
          common_confusions: Json | null
          created_at: string
          handwriting_notes: string | null
          id: string
          sample_count: number | null
          student_id: string
          updated_at: string
        }
        Insert: {
          common_confusions?: Json | null
          created_at?: string
          handwriting_notes?: string | null
          id?: string
          sample_count?: number | null
          student_id: string
          updated_at?: string
        }
        Update: {
          common_confusions?: Json | null
          created_at?: string
          handwriting_notes?: string | null
          id?: string
          sample_count?: number | null
          student_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_learning_dna: {
        Row: {
          affective_patterns: Json
          behavioral_patterns: Json
          cognitive_patterns: Json
          created_at: string
          error_mastery_patterns: Json
          id: string
          last_dna_update: string
          meta_cognitive_patterns: Json
          performance_patterns: Json
          student_id: string
          top_5_patterns: Json
          total_interactions: number
          total_questions_answered: number
          total_sessions: number
          total_study_minutes: number
          updated_at: string
        }
        Insert: {
          affective_patterns?: Json
          behavioral_patterns?: Json
          cognitive_patterns?: Json
          created_at?: string
          error_mastery_patterns?: Json
          id?: string
          last_dna_update?: string
          meta_cognitive_patterns?: Json
          performance_patterns?: Json
          student_id: string
          top_5_patterns?: Json
          total_interactions?: number
          total_questions_answered?: number
          total_sessions?: number
          total_study_minutes?: number
          updated_at?: string
        }
        Update: {
          affective_patterns?: Json
          behavioral_patterns?: Json
          cognitive_patterns?: Json
          created_at?: string
          error_mastery_patterns?: Json
          id?: string
          last_dna_update?: string
          meta_cognitive_patterns?: Json
          performance_patterns?: Json
          student_id?: string
          top_5_patterns?: Json
          total_interactions?: number
          total_questions_answered?: number
          total_sessions?: number
          total_study_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      student_learning_profiles: {
        Row: {
          analogies_that_worked: Json | null
          avg_session_duration_minutes: number | null
          best_subjects: Json | null
          consistency_score: number | null
          created_at: string | null
          current_difficulty_level: number | null
          difficulty_progression_rate: number | null
          id: string
          learning_pace: string | null
          mastered_concepts: Json | null
          misconceptions_identified: Json | null
          preferred_hint_level: number | null
          preferred_session_length: number | null
          preferred_study_time: string | null
          struggle_patterns: Json | null
          student_id: string
          total_mastery_tests_passed: number | null
          total_mastery_tests_taken: number | null
          total_questions_attempted: number | null
          total_questions_correct: number | null
          updated_at: string | null
          weak_concepts: Json | null
        }
        Insert: {
          analogies_that_worked?: Json | null
          avg_session_duration_minutes?: number | null
          best_subjects?: Json | null
          consistency_score?: number | null
          created_at?: string | null
          current_difficulty_level?: number | null
          difficulty_progression_rate?: number | null
          id?: string
          learning_pace?: string | null
          mastered_concepts?: Json | null
          misconceptions_identified?: Json | null
          preferred_hint_level?: number | null
          preferred_session_length?: number | null
          preferred_study_time?: string | null
          struggle_patterns?: Json | null
          student_id: string
          total_mastery_tests_passed?: number | null
          total_mastery_tests_taken?: number | null
          total_questions_attempted?: number | null
          total_questions_correct?: number | null
          updated_at?: string | null
          weak_concepts?: Json | null
        }
        Update: {
          analogies_that_worked?: Json | null
          avg_session_duration_minutes?: number | null
          best_subjects?: Json | null
          consistency_score?: number | null
          created_at?: string | null
          current_difficulty_level?: number | null
          difficulty_progression_rate?: number | null
          id?: string
          learning_pace?: string | null
          mastered_concepts?: Json | null
          misconceptions_identified?: Json | null
          preferred_hint_level?: number | null
          preferred_session_length?: number | null
          preferred_study_time?: string | null
          struggle_patterns?: Json | null
          student_id?: string
          total_mastery_tests_passed?: number | null
          total_mastery_tests_taken?: number | null
          total_questions_attempted?: number | null
          total_questions_correct?: number | null
          updated_at?: string | null
          weak_concepts?: Json | null
        }
        Relationships: []
      }
      student_progress: {
        Row: {
          created_at: string
          date: string
          hints_used: number
          id: string
          questions_asked: number
          student_id: string
          subjects: Json
          time_spent_minutes: number
        }
        Insert: {
          created_at?: string
          date?: string
          hints_used?: number
          id?: string
          questions_asked?: number
          student_id: string
          subjects?: Json
          time_spent_minutes?: number
        }
        Update: {
          created_at?: string
          date?: string
          hints_used?: number
          id?: string
          questions_asked?: number
          student_id?: string
          subjects?: Json
          time_spent_minutes?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_progress_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_reference_mappings: {
        Row: {
          chapters_mapped: number | null
          created_at: string | null
          id: string
          match_confidence: number | null
          matched_at: string | null
          reference_textbook_id: string | null
          student_textbook_id: string | null
          topics_populated: number | null
          updated_at: string | null
        }
        Insert: {
          chapters_mapped?: number | null
          created_at?: string | null
          id?: string
          match_confidence?: number | null
          matched_at?: string | null
          reference_textbook_id?: string | null
          student_textbook_id?: string | null
          topics_populated?: number | null
          updated_at?: string | null
        }
        Update: {
          chapters_mapped?: number | null
          created_at?: string | null
          id?: string
          match_confidence?: number | null
          matched_at?: string | null
          reference_textbook_id?: string | null
          student_textbook_id?: string | null
          topics_populated?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_reference_mappings_reference_textbook_id_fkey"
            columns: ["reference_textbook_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_reference_mappings_student_textbook_id_fkey"
            columns: ["student_textbook_id"]
            isOneToOne: false
            referencedRelation: "student_textbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      student_textbooks: {
        Row: {
          completed_chapters: number | null
          created_at: string | null
          current_chapter_index: number | null
          id: string
          is_active: boolean | null
          reference_textbook_id: string | null
          source_type: string | null
          student_id: string
          subject: string
          textbook_index_id: string
          total_chapters: number | null
          updated_at: string | null
        }
        Insert: {
          completed_chapters?: number | null
          created_at?: string | null
          current_chapter_index?: number | null
          id?: string
          is_active?: boolean | null
          reference_textbook_id?: string | null
          source_type?: string | null
          student_id: string
          subject: string
          textbook_index_id: string
          total_chapters?: number | null
          updated_at?: string | null
        }
        Update: {
          completed_chapters?: number | null
          created_at?: string | null
          current_chapter_index?: number | null
          id?: string
          is_active?: boolean | null
          reference_textbook_id?: string | null
          source_type?: string | null
          student_id?: string
          subject?: string
          textbook_index_id?: string
          total_chapters?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_textbooks_reference_textbook_id_fkey"
            columns: ["reference_textbook_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_textbooks_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_textbooks_textbook_index_id_fkey"
            columns: ["textbook_index_id"]
            isOneToOne: false
            referencedRelation: "textbook_indices"
            referencedColumns: ["id"]
          },
        ]
      }
      study_sessions: {
        Row: {
          duration_minutes: number | null
          ended_at: string | null
          focus_score: number | null
          hints_used: number | null
          id: string
          questions_attempted: number | null
          questions_correct: number | null
          session_type: string | null
          started_at: string | null
          student_id: string
          subject: string
          topics_covered: string[] | null
        }
        Insert: {
          duration_minutes?: number | null
          ended_at?: string | null
          focus_score?: number | null
          hints_used?: number | null
          id?: string
          questions_attempted?: number | null
          questions_correct?: number | null
          session_type?: string | null
          started_at?: string | null
          student_id: string
          subject: string
          topics_covered?: string[] | null
        }
        Update: {
          duration_minutes?: number | null
          ended_at?: string | null
          focus_score?: number | null
          hints_used?: number | null
          id?: string
          questions_attempted?: number | null
          questions_correct?: number | null
          session_type?: string | null
          started_at?: string | null
          student_id?: string
          subject?: string
          topics_covered?: string[] | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string | null
          current_period_end: string
          current_period_start: string
          id: string
          plan_type: string
          questions_limit: number
          questions_used: number
          reset_date: string
          status: string
          trial_ends_at: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_period_end?: string
          current_period_start?: string
          id?: string
          plan_type: string
          questions_limit?: number
          questions_used?: number
          reset_date?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_period_end?: string
          current_period_start?: string
          id?: string
          plan_type?: string
          questions_limit?: number
          questions_used?: number
          reset_date?: string
          status?: string
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      teaching_sessions: {
        Row: {
          academic_level: string
          archived_messages: Json | null
          audio_input_duration_seconds: number | null
          completed_at: string | null
          concepts_covered: string[] | null
          conversation_part: number | null
          created_at: string
          detected_language: string | null
          id: string
          is_active: boolean | null
          language_match: boolean | null
          language_retry_count: number | null
          last_interaction_at: string
          messages: Json
          parent_conversation_id: string | null
          problem_solving_state: Json | null
          question_id: string | null
          response_language: string | null
          session_duration_minutes: number | null
          session_type: string
          started_at: string
          student_id: string
          student_understanding_level: number | null
          subject: string
          textbook_chapter_id: string | null
          textbook_references: string[] | null
          topic: string | null
          tutor_type: string
          voice_mode_enabled: boolean | null
        }
        Insert: {
          academic_level: string
          archived_messages?: Json | null
          audio_input_duration_seconds?: number | null
          completed_at?: string | null
          concepts_covered?: string[] | null
          conversation_part?: number | null
          created_at?: string
          detected_language?: string | null
          id?: string
          is_active?: boolean | null
          language_match?: boolean | null
          language_retry_count?: number | null
          last_interaction_at?: string
          messages?: Json
          parent_conversation_id?: string | null
          problem_solving_state?: Json | null
          question_id?: string | null
          response_language?: string | null
          session_duration_minutes?: number | null
          session_type?: string
          started_at?: string
          student_id: string
          student_understanding_level?: number | null
          subject: string
          textbook_chapter_id?: string | null
          textbook_references?: string[] | null
          topic?: string | null
          tutor_type: string
          voice_mode_enabled?: boolean | null
        }
        Update: {
          academic_level?: string
          archived_messages?: Json | null
          audio_input_duration_seconds?: number | null
          completed_at?: string | null
          concepts_covered?: string[] | null
          conversation_part?: number | null
          created_at?: string
          detected_language?: string | null
          id?: string
          is_active?: boolean | null
          language_match?: boolean | null
          language_retry_count?: number | null
          last_interaction_at?: string
          messages?: Json
          parent_conversation_id?: string | null
          problem_solving_state?: Json | null
          question_id?: string | null
          response_language?: string | null
          session_duration_minutes?: number | null
          session_type?: string
          started_at?: string
          student_id?: string
          student_understanding_level?: number | null
          subject?: string
          textbook_chapter_id?: string | null
          textbook_references?: string[] | null
          topic?: string | null
          tutor_type?: string
          voice_mode_enabled?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "teaching_sessions_parent_conversation_id_fkey"
            columns: ["parent_conversation_id"]
            isOneToOne: false
            referencedRelation: "teaching_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_sessions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      textbook_chapter_mapping: {
        Row: {
          created_at: string | null
          extra_topics: string[] | null
          id: string
          is_exact_match: boolean | null
          match_confidence: number | null
          missing_topics: string[] | null
          reference_chapter_number: number | null
          reference_chapter_title: string | null
          reference_textbook_id: string
          reference_topics: string[] | null
          student_chapter_number: number
          student_chapter_title: string
          student_textbook_id: string
          student_topics: string[] | null
          topics_coverage_percentage: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          extra_topics?: string[] | null
          id?: string
          is_exact_match?: boolean | null
          match_confidence?: number | null
          missing_topics?: string[] | null
          reference_chapter_number?: number | null
          reference_chapter_title?: string | null
          reference_textbook_id: string
          reference_topics?: string[] | null
          student_chapter_number: number
          student_chapter_title: string
          student_textbook_id: string
          student_topics?: string[] | null
          topics_coverage_percentage?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          extra_topics?: string[] | null
          id?: string
          is_exact_match?: boolean | null
          match_confidence?: number | null
          missing_topics?: string[] | null
          reference_chapter_number?: number | null
          reference_chapter_title?: string | null
          reference_textbook_id?: string
          reference_topics?: string[] | null
          student_chapter_number?: number
          student_chapter_title?: string
          student_textbook_id?: string
          student_topics?: string[] | null
          topics_coverage_percentage?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "textbook_chapter_mapping_reference_textbook_id_fkey"
            columns: ["reference_textbook_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "textbook_chapter_mapping_student_textbook_id_fkey"
            columns: ["student_textbook_id"]
            isOneToOne: false
            referencedRelation: "textbook_indices"
            referencedColumns: ["id"]
          },
        ]
      }
      textbook_indices: {
        Row: {
          book_title: string | null
          created_at: string
          curriculum_type: string | null
          error_message: string | null
          extracted_chapters: Json | null
          grade_level: string | null
          id: string
          image_url: string
          mapping_confidence: number | null
          mapping_status: string | null
          processing_status: string
          publisher: string | null
          reference_textbook_id: string | null
          student_id: string
          subject: string
          topics_enhanced: boolean | null
          topics_source: string | null
          updated_at: string
          user_confirmed: boolean | null
        }
        Insert: {
          book_title?: string | null
          created_at?: string
          curriculum_type?: string | null
          error_message?: string | null
          extracted_chapters?: Json | null
          grade_level?: string | null
          id?: string
          image_url: string
          mapping_confidence?: number | null
          mapping_status?: string | null
          processing_status?: string
          publisher?: string | null
          reference_textbook_id?: string | null
          student_id: string
          subject: string
          topics_enhanced?: boolean | null
          topics_source?: string | null
          updated_at?: string
          user_confirmed?: boolean | null
        }
        Update: {
          book_title?: string | null
          created_at?: string
          curriculum_type?: string | null
          error_message?: string | null
          extracted_chapters?: Json | null
          grade_level?: string | null
          id?: string
          image_url?: string
          mapping_confidence?: number | null
          mapping_status?: string | null
          processing_status?: string
          publisher?: string | null
          reference_textbook_id?: string | null
          student_id?: string
          subject?: string
          topics_enhanced?: boolean | null
          topics_source?: string | null
          updated_at?: string
          user_confirmed?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "textbook_indices_reference_textbook_id_fkey"
            columns: ["reference_textbook_id"]
            isOneToOne: false
            referencedRelation: "curriculum_textbook_references"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "textbook_indices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      threshold_adjustments: {
        Row: {
          adjusted_by: string | null
          adjustment_type: string
          automated: boolean | null
          calibration_gap: number | null
          created_at: string | null
          id: string
          new_value: number
          previous_value: number
          reason: string
          subject: string
        }
        Insert: {
          adjusted_by?: string | null
          adjustment_type: string
          automated?: boolean | null
          calibration_gap?: number | null
          created_at?: string | null
          id?: string
          new_value: number
          previous_value: number
          reason: string
          subject: string
        }
        Update: {
          adjusted_by?: string | null
          adjustment_type?: string
          automated?: boolean | null
          calibration_gap?: number | null
          created_at?: string | null
          id?: string
          new_value?: number
          previous_value?: number
          reason?: string
          subject?: string
        }
        Relationships: []
      }
      topic_mastery: {
        Row: {
          attempts: number | null
          created_at: string | null
          id: string
          last_regeneration_at: string | null
          last_test_at: string | null
          mastered_at: string | null
          mastery_score: number | null
          mastery_status: string
          mastery_threshold: number | null
          questions_answered: number | null
          questions_correct: number | null
          questions_generated: Json | null
          regeneration_count: number | null
          student_id: string
          subject: string
          topic: string
          updated_at: string | null
        }
        Insert: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          last_regeneration_at?: string | null
          last_test_at?: string | null
          mastered_at?: string | null
          mastery_score?: number | null
          mastery_status?: string
          mastery_threshold?: number | null
          questions_answered?: number | null
          questions_correct?: number | null
          questions_generated?: Json | null
          regeneration_count?: number | null
          student_id: string
          subject: string
          topic: string
          updated_at?: string | null
        }
        Update: {
          attempts?: number | null
          created_at?: string | null
          id?: string
          last_regeneration_at?: string | null
          last_test_at?: string | null
          mastered_at?: string | null
          mastery_score?: number | null
          mastery_status?: string
          mastery_threshold?: number | null
          questions_answered?: number | null
          questions_correct?: number | null
          questions_generated?: Json | null
          regeneration_count?: number | null
          student_id?: string
          subject?: string
          topic?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      tutor_conversations: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          messages: Json
          question_id: string
          student_id: string
          tutor_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          messages?: Json
          question_id: string
          student_id: string
          tutor_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          messages?: Json
          question_id?: string
          student_id?: string
          tutor_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tutor_conversations_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      tutor_response_fact_check: {
        Row: {
          case_law_checked: number | null
          checked_at: string | null
          constitutional_facts_checked: number | null
          economic_data_checked: number | null
          fact_check_duration_ms: number | null
          facts_extracted: number | null
          facts_unverified: number | null
          facts_verified: number | null
          factual_errors: Json | null
          historical_facts_checked: number | null
          id: string
          response_text: string
          session_id: string | null
          student_id: string
          tutor_type: string
          uncertain_facts: Json | null
          verification_confidence: number | null
        }
        Insert: {
          case_law_checked?: number | null
          checked_at?: string | null
          constitutional_facts_checked?: number | null
          economic_data_checked?: number | null
          fact_check_duration_ms?: number | null
          facts_extracted?: number | null
          facts_unverified?: number | null
          facts_verified?: number | null
          factual_errors?: Json | null
          historical_facts_checked?: number | null
          id?: string
          response_text: string
          session_id?: string | null
          student_id: string
          tutor_type: string
          uncertain_facts?: Json | null
          verification_confidence?: number | null
        }
        Update: {
          case_law_checked?: number | null
          checked_at?: string | null
          constitutional_facts_checked?: number | null
          economic_data_checked?: number | null
          fact_check_duration_ms?: number | null
          facts_extracted?: number | null
          facts_unverified?: number | null
          facts_verified?: number | null
          factual_errors?: Json | null
          historical_facts_checked?: number | null
          id?: string
          response_text?: string
          session_id?: string | null
          student_id?: string
          tutor_type?: string
          uncertain_facts?: Json | null
          verification_confidence?: number | null
        }
        Relationships: []
      }
      unlocked_topics: {
        Row: {
          curriculum_id: string
          id: string
          mastery_level: number | null
          questions_attempted: number | null
          questions_correct: number | null
          student_id: string
          unlocked_at: string | null
        }
        Insert: {
          curriculum_id: string
          id?: string
          mastery_level?: number | null
          questions_attempted?: number | null
          questions_correct?: number | null
          student_id: string
          unlocked_at?: string | null
        }
        Update: {
          curriculum_id?: string
          id?: string
          mastery_level?: number | null
          questions_attempted?: number | null
          questions_correct?: number | null
          student_id?: string
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unlocked_topics_curriculum_id_fkey"
            columns: ["curriculum_id"]
            isOneToOne: false
            referencedRelation: "curriculum"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_answer_practice: {
        Row: {
          analysis_score: number | null
          content_score: number | null
          created_at: string | null
          current_affairs_missed: string[] | null
          evaluator_feedback: string | null
          id: string
          improvements: string[] | null
          missing_points: string[] | null
          model_answer: string | null
          overall_score: number | null
          presentation_score: number | null
          question_id: string | null
          question_text: string
          strengths: string[] | null
          structure_score: number | null
          student_answer: string
          student_id: string
          submitted_at: string | null
          time_taken_minutes: number | null
          word_count: number
        }
        Insert: {
          analysis_score?: number | null
          content_score?: number | null
          created_at?: string | null
          current_affairs_missed?: string[] | null
          evaluator_feedback?: string | null
          id?: string
          improvements?: string[] | null
          missing_points?: string[] | null
          model_answer?: string | null
          overall_score?: number | null
          presentation_score?: number | null
          question_id?: string | null
          question_text: string
          strengths?: string[] | null
          structure_score?: number | null
          student_answer: string
          student_id: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          word_count: number
        }
        Update: {
          analysis_score?: number | null
          content_score?: number | null
          created_at?: string | null
          current_affairs_missed?: string[] | null
          evaluator_feedback?: string | null
          id?: string
          improvements?: string[] | null
          missing_points?: string[] | null
          model_answer?: string | null
          overall_score?: number | null
          presentation_score?: number | null
          question_id?: string | null
          question_text?: string
          strengths?: string[] | null
          structure_score?: number | null
          student_answer?: string
          student_id?: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          word_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "upsc_answer_practice_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "upsc_question_bank"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsc_answer_practice_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "upsc_question_bank_student"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_current_affairs: {
        Row: {
          category: string
          content: Json
          created_at: string | null
          date: string
          id: string
          importance_score: number | null
          related_syllabus_topics: string[] | null
          source: string | null
          source_citation: string | null
          source_organization: string | null
          updated_at: string | null
          user_id: string
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          category: string
          content: Json
          created_at?: string | null
          date: string
          id?: string
          importance_score?: number | null
          related_syllabus_topics?: string[] | null
          source?: string | null
          source_citation?: string | null
          source_organization?: string | null
          updated_at?: string | null
          user_id: string
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          category?: string
          content?: Json
          created_at?: string | null
          date?: string
          id?: string
          importance_score?: number | null
          related_syllabus_topics?: string[] | null
          source?: string | null
          source_citation?: string | null
          source_organization?: string | null
          updated_at?: string | null
          user_id?: string
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      upsc_daf_profile: {
        Row: {
          achievements: Json | null
          created_at: string | null
          educational_background: Json | null
          hobbies: Json | null
          home_state: string | null
          id: string
          languages_known: string[] | null
          optional_subject: string | null
          student_id: string
          updated_at: string | null
          work_experience: Json | null
        }
        Insert: {
          achievements?: Json | null
          created_at?: string | null
          educational_background?: Json | null
          hobbies?: Json | null
          home_state?: string | null
          id?: string
          languages_known?: string[] | null
          optional_subject?: string | null
          student_id: string
          updated_at?: string | null
          work_experience?: Json | null
        }
        Update: {
          achievements?: Json | null
          created_at?: string | null
          educational_background?: Json | null
          hobbies?: Json | null
          home_state?: string | null
          id?: string
          languages_known?: string[] | null
          optional_subject?: string | null
          student_id?: string
          updated_at?: string | null
          work_experience?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_daf_profile_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_essay_practice: {
        Row: {
          conclusion_impact_score: number | null
          created_at: string | null
          depth_originality_score: number | null
          essay_category: string | null
          essay_topic: string
          evaluator_feedback: string | null
          examples_perspectives_score: number | null
          id: string
          improvements: string[] | null
          language_expression_score: number | null
          missing_perspectives: string[] | null
          strengths: string[] | null
          structure_coherence_score: number | null
          student_essay: string
          student_id: string
          submitted_at: string | null
          time_taken_minutes: number | null
          total_score: number | null
          word_count: number
        }
        Insert: {
          conclusion_impact_score?: number | null
          created_at?: string | null
          depth_originality_score?: number | null
          essay_category?: string | null
          essay_topic: string
          evaluator_feedback?: string | null
          examples_perspectives_score?: number | null
          id?: string
          improvements?: string[] | null
          language_expression_score?: number | null
          missing_perspectives?: string[] | null
          strengths?: string[] | null
          structure_coherence_score?: number | null
          student_essay: string
          student_id: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          total_score?: number | null
          word_count: number
        }
        Update: {
          conclusion_impact_score?: number | null
          created_at?: string | null
          depth_originality_score?: number | null
          essay_category?: string | null
          essay_topic?: string
          evaluator_feedback?: string | null
          examples_perspectives_score?: number | null
          id?: string
          improvements?: string[] | null
          language_expression_score?: number | null
          missing_perspectives?: string[] | null
          strengths?: string[] | null
          structure_coherence_score?: number | null
          student_essay?: string
          student_id?: string
          submitted_at?: string | null
          time_taken_minutes?: number | null
          total_score?: number | null
          word_count?: number
        }
        Relationships: []
      }
      upsc_essays: {
        Row: {
          ai_evaluation: Json | null
          created_at: string | null
          essay_content: string | null
          id: string
          score: number | null
          started_at: string | null
          student_id: string
          submitted_at: string | null
          theme: string
          time_taken_minutes: number | null
          topic: string
          updated_at: string | null
          word_count: number | null
          word_count_target: number | null
        }
        Insert: {
          ai_evaluation?: Json | null
          created_at?: string | null
          essay_content?: string | null
          id?: string
          score?: number | null
          started_at?: string | null
          student_id: string
          submitted_at?: string | null
          theme: string
          time_taken_minutes?: number | null
          topic: string
          updated_at?: string | null
          word_count?: number | null
          word_count_target?: number | null
        }
        Update: {
          ai_evaluation?: Json | null
          created_at?: string | null
          essay_content?: string | null
          id?: string
          score?: number | null
          started_at?: string | null
          student_id?: string
          submitted_at?: string | null
          theme?: string
          time_taken_minutes?: number | null
          topic?: string
          updated_at?: string | null
          word_count?: number | null
          word_count_target?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_essays_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_mock_interviews: {
        Row: {
          completed_at: string | null
          conversation_history: Json | null
          created_at: string | null
          daf_profile_id: string | null
          duration_minutes: number | null
          evaluation: Json | null
          id: string
          interview_type: string
          overall_score: number | null
          questions_asked: number | null
          started_at: string | null
          status: string | null
          student_id: string
          updated_at: string | null
        }
        Insert: {
          completed_at?: string | null
          conversation_history?: Json | null
          created_at?: string | null
          daf_profile_id?: string | null
          duration_minutes?: number | null
          evaluation?: Json | null
          id?: string
          interview_type: string
          overall_score?: number | null
          questions_asked?: number | null
          started_at?: string | null
          status?: string | null
          student_id: string
          updated_at?: string | null
        }
        Update: {
          completed_at?: string | null
          conversation_history?: Json | null
          created_at?: string | null
          daf_profile_id?: string | null
          duration_minutes?: number | null
          evaluation?: Json | null
          id?: string
          interview_type?: string
          overall_score?: number | null
          questions_asked?: number | null
          started_at?: string | null
          status?: string | null
          student_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "upsc_mock_interviews_daf_profile_id_fkey"
            columns: ["daf_profile_id"]
            isOneToOne: false
            referencedRelation: "upsc_daf_profile"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upsc_mock_interviews_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      upsc_prelims_tests: {
        Row: {
          completed_at: string | null
          correct_answers: number | null
          created_at: string | null
          difficulty_level: string | null
          duration_minutes: number
          id: string
          marked_for_review: number[] | null
          questions_attempted: number | null
          questions_data: Json
          score: number | null
          started_at: string | null
          status: string | null
          student_answers: Json | null
          student_id: string
          subjects_covered: string[] | null
          test_name: string
          test_type: string
          time_per_question_avg: number | null
          time_taken_minutes: number | null
          topic_wise_accuracy: Json | null
          topics_covered: string[] | null
          total_questions: number
          unattempted: number | null
          updated_at: string | null
          wrong_answers: number | null
        }
        Insert: {
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          difficulty_level?: string | null
          duration_minutes?: number
          id?: string
          marked_for_review?: number[] | null
          questions_attempted?: number | null
          questions_data: Json
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_answers?: Json | null
          student_id: string
          subjects_covered?: string[] | null
          test_name: string
          test_type: string
          time_per_question_avg?: number | null
          time_taken_minutes?: number | null
          topic_wise_accuracy?: Json | null
          topics_covered?: string[] | null
          total_questions?: number
          unattempted?: number | null
          updated_at?: string | null
          wrong_answers?: number | null
        }
        Update: {
          completed_at?: string | null
          correct_answers?: number | null
          created_at?: string | null
          difficulty_level?: string | null
          duration_minutes?: number
          id?: string
          marked_for_review?: number[] | null
          questions_attempted?: number | null
          questions_data?: Json
          score?: number | null
          started_at?: string | null
          status?: string | null
          student_answers?: Json | null
          student_id?: string
          subjects_covered?: string[] | null
          test_name?: string
          test_type?: string
          time_per_question_avg?: number | null
          time_taken_minutes?: number | null
          topic_wise_accuracy?: Json | null
          topics_covered?: string[] | null
          total_questions?: number
          unattempted?: number | null
          updated_at?: string | null
          wrong_answers?: number | null
        }
        Relationships: []
      }
      upsc_question_bank: {
        Row: {
          created_at: string | null
          difficulty_level: string | null
          exam_type: string
          id: string
          is_authentic_pyq: boolean | null
          is_pyq: boolean | null
          marks: number | null
          official_answer_key: string | null
          paper_name: string | null
          pyq_paper: string | null
          pyq_question_number: string | null
          pyq_year: number | null
          question_text: string
          question_type: string
          reference_links: string[] | null
          source_document: string | null
          sub_topic: string | null
          subject: string
          tags: string[] | null
          topic: string
          updated_at: string | null
          verification_status: string | null
          verified_at: string | null
          verified_by: string | null
          word_limit: number | null
          year: number | null
        }
        Insert: {
          created_at?: string | null
          difficulty_level?: string | null
          exam_type: string
          id?: string
          is_authentic_pyq?: boolean | null
          is_pyq?: boolean | null
          marks?: number | null
          official_answer_key?: string | null
          paper_name?: string | null
          pyq_paper?: string | null
          pyq_question_number?: string | null
          pyq_year?: number | null
          question_text: string
          question_type: string
          reference_links?: string[] | null
          source_document?: string | null
          sub_topic?: string | null
          subject: string
          tags?: string[] | null
          topic: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          word_limit?: number | null
          year?: number | null
        }
        Update: {
          created_at?: string | null
          difficulty_level?: string | null
          exam_type?: string
          id?: string
          is_authentic_pyq?: boolean | null
          is_pyq?: boolean | null
          marks?: number | null
          official_answer_key?: string | null
          paper_name?: string | null
          pyq_paper?: string | null
          pyq_question_number?: string | null
          pyq_year?: number | null
          question_text?: string
          question_type?: string
          reference_links?: string[] | null
          source_document?: string | null
          sub_topic?: string | null
          subject?: string
          tags?: string[] | null
          topic?: string
          updated_at?: string | null
          verification_status?: string | null
          verified_at?: string | null
          verified_by?: string | null
          word_limit?: number | null
          year?: number | null
        }
        Relationships: []
      }
      upsc_study_roadmap: {
        Row: {
          created_at: string | null
          current_knowledge_level: string | null
          current_phase: string | null
          daily_study_hours: number
          daily_timetable: Json | null
          id: string
          is_working_professional: boolean | null
          last_updated: string | null
          mock_test_schedule: Json | null
          optional_subject: string | null
          phase_wise_plan: Json
          preparation_start_date: string
          revision_cycles: Json | null
          roadmap_data: Json
          student_id: string
          syllabus_completion_percentage: Json | null
          target_exam_year: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          current_knowledge_level?: string | null
          current_phase?: string | null
          daily_study_hours: number
          daily_timetable?: Json | null
          id?: string
          is_working_professional?: boolean | null
          last_updated?: string | null
          mock_test_schedule?: Json | null
          optional_subject?: string | null
          phase_wise_plan: Json
          preparation_start_date: string
          revision_cycles?: Json | null
          roadmap_data: Json
          student_id: string
          syllabus_completion_percentage?: Json | null
          target_exam_year: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          current_knowledge_level?: string | null
          current_phase?: string | null
          daily_study_hours?: number
          daily_timetable?: Json | null
          id?: string
          is_working_professional?: boolean | null
          last_updated?: string | null
          mock_test_schedule?: Json | null
          optional_subject?: string | null
          phase_wise_plan?: Json
          preparation_start_date?: string
          revision_cycles?: Json | null
          roadmap_data?: Json
          student_id?: string
          syllabus_completion_percentage?: Json | null
          target_exam_year?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      upsc_study_roadmaps: {
        Row: {
          created_at: string | null
          days_remaining: number
          exam_date: string
          id: string
          roadmap_data: Json
          subjects: string[]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          days_remaining: number
          exam_date: string
          id?: string
          roadmap_data: Json
          subjects: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          days_remaining?: number
          exam_date?: string
          id?: string
          roadmap_data?: Json
          subjects?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_storage_quotas: {
        Row: {
          bytes_limit: number
          bytes_used: number
          created_at: string
          file_count: number
          file_count_limit: number
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          bytes_limit?: number
          bytes_used?: number
          created_at?: string
          file_count?: number
          file_count_limit?: number
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bytes_limit?: number
          bytes_used?: number
          created_at?: string
          file_count?: number
          file_count_limit?: number
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      verification_accuracy: {
        Row: {
          ai_confidence: number | null
          ai_decision: boolean
          created_at: string
          expert_decision: boolean | null
          id: string
          levenshtein_distance: number | null
          metadata: Json | null
          reviewed_at: string | null
          reviewed_by: string | null
          student_id: string
          subject: string
          verification_id: string | null
          verification_method: string
          was_ai_correct: boolean | null
        }
        Insert: {
          ai_confidence?: number | null
          ai_decision: boolean
          created_at?: string
          expert_decision?: boolean | null
          id?: string
          levenshtein_distance?: number | null
          metadata?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id: string
          subject: string
          verification_id?: string | null
          verification_method: string
          was_ai_correct?: boolean | null
        }
        Update: {
          ai_confidence?: number | null
          ai_decision?: boolean
          created_at?: string
          expert_decision?: boolean | null
          id?: string
          levenshtein_distance?: number | null
          metadata?: Json | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id?: string
          subject?: string
          verification_id?: string | null
          verification_method?: string
          was_ai_correct?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_accuracy_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "answer_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_review_queue: {
        Row: {
          ai_confidence: number | null
          ai_feedback: string | null
          ai_verdict: boolean | null
          created_at: string
          expert_feedback: string | null
          expert_verdict: boolean | null
          id: string
          priority: string | null
          question_text: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string | null
          student_answer: string
          student_id: string
          subject: string
          verification_id: string | null
        }
        Insert: {
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_verdict?: boolean | null
          created_at?: string
          expert_feedback?: string | null
          expert_verdict?: boolean | null
          id?: string
          priority?: string | null
          question_text: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          student_answer: string
          student_id: string
          subject: string
          verification_id?: string | null
        }
        Update: {
          ai_confidence?: number | null
          ai_feedback?: string | null
          ai_verdict?: boolean | null
          created_at?: string
          expert_feedback?: string | null
          expert_verdict?: boolean | null
          id?: string
          priority?: string | null
          question_text?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string | null
          student_answer?: string
          student_id?: string
          subject?: string
          verification_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_review_queue_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "answer_verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      verified_answers: {
        Row: {
          acceptable_variations: Json | null
          correct_answer: string
          created_at: string
          created_by: string | null
          difficulty_level: string
          expert_reviewed: boolean | null
          explanation: string | null
          id: string
          partial_credit_criteria: Json | null
          question_id: string
          question_text: string
          subject: string
          topic: string | null
          updated_at: string
        }
        Insert: {
          acceptable_variations?: Json | null
          correct_answer: string
          created_at?: string
          created_by?: string | null
          difficulty_level: string
          expert_reviewed?: boolean | null
          explanation?: string | null
          id?: string
          partial_credit_criteria?: Json | null
          question_id: string
          question_text: string
          subject: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          acceptable_variations?: Json | null
          correct_answer?: string
          created_at?: string
          created_by?: string | null
          difficulty_level?: string
          expert_reviewed?: boolean | null
          explanation?: string | null
          id?: string
          partial_credit_criteria?: Json | null
          question_id?: string
          question_text?: string
          subject?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      voice_usage_logs: {
        Row: {
          audio_duration_seconds: number | null
          created_at: string | null
          detected_language: string | null
          id: string
          model_used: string | null
          session_id: string | null
          user_id: string
        }
        Insert: {
          audio_duration_seconds?: number | null
          created_at?: string | null
          detected_language?: string | null
          id?: string
          model_used?: string | null
          session_id?: string | null
          user_id: string
        }
        Update: {
          audio_duration_seconds?: number | null
          created_at?: string | null
          detected_language?: string | null
          id?: string
          model_used?: string | null
          session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_usage_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "teaching_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      institutes_member_view: {
        Row: {
          city: string | null
          created_at: string | null
          id: string | null
          institute_type: string | null
          is_active: boolean | null
          name: string | null
          state: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string | null
          id?: string | null
          institute_type?: string | null
          is_active?: boolean | null
          name?: string | null
          state?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string | null
          id?: string | null
          institute_type?: string | null
          is_active?: boolean | null
          name?: string | null
          state?: string | null
        }
        Relationships: []
      }
      institutes_public_info: {
        Row: {
          address: string | null
          board_affiliation: string | null
          city: string | null
          created_at: string | null
          id: string | null
          institute_type: string | null
          is_active: boolean | null
          name: string | null
          owner_user_id: string | null
          state: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          board_affiliation?: string | null
          city?: string | null
          created_at?: string | null
          id?: string | null
          institute_type?: string | null
          is_active?: boolean | null
          name?: string | null
          owner_user_id?: string | null
          state?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          board_affiliation?: string | null
          city?: string | null
          created_at?: string | null
          id?: string | null
          institute_type?: string | null
          is_active?: boolean | null
          name?: string | null
          owner_user_id?: string | null
          state?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      upsc_question_bank_student: {
        Row: {
          created_at: string | null
          difficulty_level: string | null
          exam_type: string | null
          id: string | null
          is_authentic_pyq: boolean | null
          is_pyq: boolean | null
          marks: number | null
          paper_name: string | null
          pyq_paper: string | null
          pyq_question_number: string | null
          pyq_year: number | null
          question_text: string | null
          question_type: string | null
          reference_links: string[] | null
          source_document: string | null
          sub_topic: string | null
          subject: string | null
          tags: string[] | null
          topic: string | null
          verification_status: string | null
          word_limit: number | null
          year: number | null
        }
        Insert: {
          created_at?: string | null
          difficulty_level?: string | null
          exam_type?: string | null
          id?: string | null
          is_authentic_pyq?: boolean | null
          is_pyq?: boolean | null
          marks?: number | null
          paper_name?: string | null
          pyq_paper?: string | null
          pyq_question_number?: string | null
          pyq_year?: number | null
          question_text?: string | null
          question_type?: string | null
          reference_links?: string[] | null
          source_document?: string | null
          sub_topic?: string | null
          subject?: string | null
          tags?: string[] | null
          topic?: string | null
          verification_status?: string | null
          word_limit?: number | null
          year?: number | null
        }
        Update: {
          created_at?: string | null
          difficulty_level?: string | null
          exam_type?: string | null
          id?: string | null
          is_authentic_pyq?: boolean | null
          is_pyq?: boolean | null
          marks?: number | null
          paper_name?: string | null
          pyq_paper?: string | null
          pyq_question_number?: string | null
          pyq_year?: number | null
          question_text?: string | null
          question_type?: string | null
          reference_links?: string[] | null
          source_document?: string | null
          sub_topic?: string | null
          subject?: string | null
          tags?: string[] | null
          topic?: string | null
          verification_status?: string | null
          word_limit?: number | null
          year?: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      approve_parent_link: { Args: { p_request_id: string }; Returns: boolean }
      award_educoins: {
        Args: {
          p_amount: number
          p_description: string
          p_source_id: string
          p_source_type: string
          p_user_id: string
        }
        Returns: {
          out_coins_awarded: number
          out_error_message: string
          out_monthly_earned: number
          out_monthly_limit_reached: boolean
          out_new_balance: number
          out_success: boolean
        }[]
      }
      calculate_grade_improvement: {
        Args: { p_student_id: string; p_subject: string }
        Returns: number
      }
      calculate_similarity: {
        Args: { text1: string; text2: string }
        Returns: number
      }
      calculate_top_5_patterns: {
        Args: { p_student_id: string }
        Returns: Json
      }
      generate_referral_code: { Args: never; Returns: string }
      get_available_references: {
        Args: {
          p_curriculum_type: string
          p_grade_level: string
          p_state?: string
          p_subject: string
        }
        Returns: {
          book_title: string
          edition: string
          has_image: boolean
          id: string
          is_official: boolean
          popularity_score: number
          publisher: string
          total_chapters: number
        }[]
      }
      get_classroom_institute: {
        Args: { _classroom_id: string }
        Returns: string
      }
      get_educoin_wallet_summary: {
        Args: { p_user_id: string }
        Returns: {
          balance: number
          expiring_soon: number
          lifetime_earned: number
          lifetime_redeemed: number
          monthly_earned: number
          monthly_remaining: number
          redemptions_remaining: number
          redemptions_this_month: number
          wallet_id: string
        }[]
      }
      get_original_baseline: {
        Args: { p_student_id: string; p_subject: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_question_count: {
        Args: { p_subscription_id: string }
        Returns: {
          allowed: boolean
          plan_type: string
          questions_limit: number
          questions_used: number
        }[]
      }
      initialize_student_dna: {
        Args: { p_student_id: string }
        Returns: string
      }
      is_classroom_student: {
        Args: { _classroom_id: string; _user_id: string }
        Returns: boolean
      }
      is_classroom_teacher: {
        Args: { _classroom_id: string; _user_id: string }
        Returns: boolean
      }
      is_institute_member: {
        Args: { _institute_id: string; _user_id: string }
        Returns: boolean
      }
      is_institute_owner: {
        Args: { _institute_id: string; _user_id: string }
        Returns: boolean
      }
      redeem_educoins: {
        Args: {
          p_coins_amount: number
          p_user_id: string
          p_voucher_brand: string
          p_voucher_category: string
        }
        Returns: {
          error_message: string
          new_balance: number
          redemption_id: string
          redemptions_this_month: number
          success: boolean
          voucher_value_inr: number
        }[]
      }
      release_storage_space: {
        Args: { p_file_size: number; p_user_id: string }
        Returns: boolean
      }
      reserve_storage_space: {
        Args: { p_file_name: string; p_file_size: number; p_user_id: string }
        Returns: {
          allowed: boolean
          bytes_limit: number
          bytes_remaining: number
          bytes_used: number
          error_message: string
          file_count: number
          file_count_limit: number
        }[]
      }
      rollback_question_count: { Args: { p_user_id: string }; Returns: boolean }
      submit_mastery_answer_atomic: {
        Args: {
          p_ai_feedback: string
          p_chapter_index?: number
          p_difficulty: string
          p_is_correct: boolean
          p_question_id: string
          p_question_text: string
          p_student_answer: string
          p_student_id: string
          p_student_textbook_id?: string
          p_test_session_id: string
          p_topic_index?: number
        }
        Returns: {
          answered: number
          completed: boolean
          correct: number
          error_message: string
          final_score: number
          passed: boolean
          success: boolean
          total: number
        }[]
      }
    }
    Enums: {
      app_role:
        | "student"
        | "parent"
        | "admin"
        | "reviewer"
        | "institute_admin"
        | "teacher"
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
      app_role: [
        "student",
        "parent",
        "admin",
        "reviewer",
        "institute_admin",
        "teacher",
      ],
    },
  },
} as const
