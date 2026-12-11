# GramKalyan — Scheme Data Standard (SDS) Specification

**Standard Name:** GramKalyan Scheme Data Standard (GK-SDS)
**Specification Version:** 2.2.1 (Phase 0 specification revision)
**Schema Dialect:** JSON Schema Draft-07 Compliant
**Enforcement Level:** Strict (Schema Validation Pre-Commit, Pre-Publish & AI-Grounding Context)
**Governing Rule:** *Zero Hallucination — Every scheme attribute must trace directly to an official Gazette Notification, Government Order (G.O.), or department circular. Sample schemes are strictly marked as 'draft' until verified by human reviewers.*

---

## 1. Objectives & Standard Principles

Welfare scheme information in India is notoriously susceptible to misinterpretation, unverified rumors, and out-of-date eligibility thresholds. The GramKalyan Scheme Data Standard provides a rigorous, machine-readable format to ensure:
1. **Linguistic Parity:** Every citizen-facing string must have both natural, reviewed Kannada (`kn`) and plain English (`en`).
2. **Verifiable Provenance:** A published record must reference a verified primary source, order identifier/date where applicable, verification date, actual creator account, and a distinct authenticated reviewer. Drafts may have unknown values and must never be treated as usable scheme facts.
3. **Deterministic Eligibility Modeling:** Eligibility criteria are mapped to typed attributes (integers, ranges, boolean flags, enums) rather than free-form prose, allowing the client-side calculator and the Gemini AI assistant to evaluate qualifications deterministically without guesswork.
4. **Transparent Fee Disclosures:** A fee is displayed only when confirmed for that specific scheme and application route by a current primary source. Unknown fees remain `null` with status `unknown`; never infer a fee from another service or a generic fee range.
5. **Automated Source Monitoring Metadata:** Published records must reference a reviewed, exact-host-approved monitoring URL. Drafts may keep the URL and content hash unknown until the target is reviewed and safely fetched; `last_hash` remains null until a successful check.

---

## 2. Complete Formal JSON Schema (Draft-07)

The schema intentionally permits unknown source-dependent values for a `draft`. The conditional rule for `status: published` requires verified benefit, document, eligibility and application data plus governance provenance. Database authorization, distinct reviewer identity, and matching approval/content revisions must be enforced by the backend; JSON Schema alone cannot enforce identity inequality.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "urn:gramkalyan:scheme-schema:v2.2.1",
  "title": "GramKalyanScheme",
  "description": "GramKalyan scheme record schema. Draft records may contain unknown source-dependent fields; published records must pass the conditional provenance and verification rules.",
  "type": "object",
  "required": [
    "id",
    "slug",
    "version",
    "status",
    "sponsoring_government",
    "department",
    "title",
    "summary",
    "benefits",
    "eligibility",
    "documents",
    "application_process",
    "governance",
    "source_monitoring"
  ],
  "additionalProperties": false,
  "properties": {
    "id": {
      "type": "string",
      "format": "uuid",
      "description": "Unique identifier for the scheme"
    },
    "slug": {
      "type": "string",
      "pattern": "^[a-z0-9]+(?:-[a-z0-9]+)*$",
      "description": "URL-safe identifier (e.g., 'gruha-lakshmi')"
    },
    "version": {
      "type": "string",
      "pattern": "^\\d+\\.\\d+\\.\\d+$",
      "description": "Semantic version of this scheme data record"
    },
    "status": {
      "type": "string",
      "enum": [
        "draft",
        "in_review",
        "published",
        "archived"
      ]
    },
    "sponsoring_government": {
      "type": "string",
      "enum": [
        "karnataka_state",
        "central_government",
        "centrally_sponsored"
      ]
    },
    "department": {
      "type": "object",
      "required": [
        "code",
        "name_en",
        "name_kn",
        "official_portal"
      ],
      "properties": {
        "code": {
          "type": "string"
        },
        "name_en": {
          "type": "string"
        },
        "name_kn": {
          "type": "string"
        },
        "official_portal": {
          "type": [
            "string",
            "null"
          ],
          "format": "uri"
        }
      }
    },
    "title": {
      "type": "object",
      "required": [
        "en",
        "kn"
      ],
      "properties": {
        "en": {
          "type": "string",
          "minLength": 5,
          "maxLength": 150
        },
        "kn": {
          "type": "string",
          "minLength": 5,
          "maxLength": 200
        }
      }
    },
    "summary": {
      "type": "object",
      "required": [
        "en",
        "kn"
      ],
      "properties": {
        "en": {
          "type": "string",
          "minLength": 20,
          "maxLength": 300
        },
        "kn": {
          "type": "string",
          "minLength": 20,
          "maxLength": 400
        }
      }
    },
    "benefits": {
      "type": "object",
      "required": [
        "type",
        "description_en",
        "description_kn",
        "verification_status"
      ],
      "properties": {
        "type": {
          "type": "string",
          "enum": [
            "direct_cash_transfer",
            "subsidy",
            "in_kind",
            "pension",
            "insurance",
            "service"
          ]
        },
        "amount_inr": {
          "type": [
            "number",
            "null"
          ],
          "minimum": 0
        },
        "frequency": {
          "type": "string",
          "enum": [
            "one_time",
            "monthly",
            "quarterly",
            "annual",
            "as_needed"
          ]
        },
        "description_en": {
          "type": "string"
        },
        "description_kn": {
          "type": "string"
        },
        "verification_status": {
          "type": "string",
          "enum": [
            "unverified",
            "verified"
          ]
        }
      }
    },
    "eligibility": {
      "type": "object",
      "required": [
        "verification_status",
        "gender_allowed",
        "caste_categories",
        "family_ration_card_types",
        "land_holding_type"
      ],
      "properties": {
        "min_age": {
          "type": [
            "integer",
            "null"
          ],
          "minimum": 0,
          "maximum": 120
        },
        "max_age": {
          "type": [
            "integer",
            "null"
          ],
          "minimum": 0,
          "maximum": 120
        },
        "gender_allowed": {
          "type": "string",
          "enum": [
            "all",
            "female_only",
            "male_only",
            "transgender_inclusive",
            "unknown"
          ]
        },
        "caste_categories": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "general",
              "obc_cat1",
              "obc_2a",
              "obc_2b",
              "obc_3a",
              "obc_3b",
              "sc",
              "st"
            ]
          }
        },
        "max_annual_income_inr": {
          "type": [
            "number",
            "null"
          ],
          "minimum": 0
        },
        "family_ration_card_types": {
          "type": "array",
          "items": {
            "type": "string",
            "enum": [
              "bpl",
              "antyodaya",
              "apl",
              "any"
            ]
          }
        },
        "land_holding_type": {
          "type": "string",
          "enum": [
            "any",
            "landless_only",
            "dry_land_only",
            "wet_land_only",
            "unknown"
          ]
        },
        "max_land_acres": {
          "type": [
            "number",
            "null"
          ],
          "minimum": 0
        },
        "disability_required": {
          "type": [
            "boolean",
            "null"
          ]
        },
        "disability_min_percentage": {
          "type": [
            "integer",
            "null"
          ],
          "minimum": 0,
          "maximum": 100
        },
        "requires_rural_resident": {
          "type": [
            "boolean",
            "null"
          ]
        },
        "special_criteria_en": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "special_criteria_kn": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "verification_status": {
          "type": "string",
          "enum": [
            "unverified",
            "verified"
          ]
        }
      }
    },
    "documents": {
      "type": "array",
      "items": {
        "type": "object",
        "required": [
          "code",
          "name_en",
          "name_kn",
          "issuing_authority_en",
          "issuing_authority_kn",
          "is_mandatory",
          "verification_status"
        ],
        "properties": {
          "code": {
            "type": "string"
          },
          "name_en": {
            "type": "string"
          },
          "name_kn": {
            "type": "string"
          },
          "issuing_authority_en": {
            "type": "string"
          },
          "issuing_authority_kn": {
            "type": "string"
          },
          "is_mandatory": {
            "type": "boolean"
          },
          "acceptable_alternatives_en": {
            "type": [
              "string",
              "null"
            ]
          },
          "acceptable_alternatives_kn": {
            "type": [
              "string",
              "null"
            ]
          },
          "verification_status": {
            "type": "string",
            "enum": [
              "unverified",
              "verified"
            ]
          }
        }
      },
      "minItems": 1
    },
    "application_process": {
      "type": "object",
      "required": [
        "mode",
        "official_portal_url",
        "statutory_fee_inr",
        "steps_en",
        "steps_kn",
        "verification_status",
        "statutory_fee_status"
      ],
      "properties": {
        "mode": {
          "type": "string",
          "enum": [
            "online_portal",
            "grama_one_csc",
            "bapuji_seva_kendra",
            "department_office",
            "hybrid",
            "unknown"
          ]
        },
        "official_portal_url": {
          "type": [
            "string",
            "null"
          ],
          "format": "uri"
        },
        "statutory_fee_inr": {
          "type": [
            "number",
            "null"
          ],
          "minimum": 0
        },
        "statutory_fee_notes_en": {
          "type": [
            "string",
            "null"
          ]
        },
        "statutory_fee_notes_kn": {
          "type": [
            "string",
            "null"
          ]
        },
        "processing_sla_days": {
          "type": [
            "integer",
            "null"
          ],
          "minimum": 1
        },
        "escalation_helpline": {
          "type": [
            "string",
            "null"
          ]
        },
        "steps_en": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "steps_kn": {
          "type": "array",
          "items": {
            "type": "string"
          }
        },
        "verification_status": {
          "type": "string",
          "enum": [
            "unverified",
            "verified"
          ]
        },
        "statutory_fee_status": {
          "type": "string",
          "enum": [
            "verified",
            "unknown",
            "not_applicable"
          ]
        }
      }
    },
    "governance": {
      "type": "object",
      "required": [
        "gazette_notification_no",
        "created_by_officer_id",
        "approved_by_reviewer_id",
        "verification_date",
        "source_citation_url",
        "approved_at",
        "content_revision",
        "approved_revision"
      ],
      "properties": {
        "gazette_notification_no": {
          "type": [
            "string",
            "null"
          ]
        },
        "order_date": {
          "type": [
            "string",
            "null"
          ],
          "format": "date"
        },
        "verification_date": {
          "type": [
            "string",
            "null"
          ],
          "format": "date"
        },
        "created_by_officer_id": {
          "type": [
            "string",
            "null"
          ],
          "format": "uuid"
        },
        "approved_by_reviewer_id": {
          "type": [
            "string",
            "null"
          ],
          "format": "uuid"
        },
        "source_citation_url": {
          "type": [
            "string",
            "null"
          ],
          "format": "uri"
        },
        "next_review_due": {
          "type": [
            "string",
            "null"
          ],
          "format": "date"
        },
        "approved_at": {
          "type": [
            "string",
            "null"
          ],
          "format": "date-time"
        },
        "content_revision": {
          "type": "integer",
          "minimum": 1
        },
        "approved_revision": {
          "type": [
            "integer",
            "null"
          ],
          "minimum": 1
        }
      }
    },
    "source_monitoring": {
      "type": "object",
      "required": [
        "monitoring_url",
        "check_interval_hours",
        "last_checked_at",
        "is_active"
      ],
      "properties": {
        "monitoring_url": {
          "type": [
            "string",
            "null"
          ],
          "format": "uri"
        },
        "check_interval_hours": {
          "type": "integer",
          "minimum": 1
        },
        "monitored_selector": {
          "type": [
            "string",
            "null"
          ]
        },
        "last_hash": {
          "type": [
            "string",
            "null"
          ],
          "pattern": "^[0-9a-f]{64}$",
          "description": "Lowercase SHA-256 hex digest; null until first successful check."
        },
        "last_checked_at": {
          "type": [
            "string",
            "null"
          ],
          "format": "date-time"
        },
        "is_active": {
          "type": "boolean"
        }
      }
    }
  },
  "allOf": [
    {
      "if": {
        "properties": {
          "status": {
            "const": "published"
          }
        },
        "required": [
          "status"
        ]
      },
      "then": {
        "properties": {
          "eligibility": {
            "properties": {
              "verification_status": {
                "const": "verified"
              }
            }
          },
          "application_process": {
            "properties": {
              "verification_status": {
                "const": "verified"
              },
              "statutory_fee_status": {
                "enum": [
                  "verified",
                  "not_applicable"
                ]
              },
              "official_portal_url": {
                "type": "string",
                "format": "uri"
              }
            }
          },
          "governance": {
            "properties": {
              "gazette_notification_no": {
                "type": "string",
                "minLength": 1
              },
              "order_date": {
                "type": "string",
                "format": "date"
              },
              "verification_date": {
                "type": "string",
                "format": "date"
              },
              "created_by_officer_id": {
                "type": "string",
                "format": "uuid"
              },
              "approved_by_reviewer_id": {
                "type": "string",
                "format": "uuid"
              },
              "source_citation_url": {
                "type": "string",
                "format": "uri"
              },
              "approved_at": {
                "type": "string",
                "format": "date-time"
              },
              "approved_revision": {
                "type": "integer",
                "minimum": 1
              }
            },
            "required": [
              "gazette_notification_no",
              "order_date",
              "verification_date",
              "created_by_officer_id",
              "approved_by_reviewer_id",
              "source_citation_url",
              "approved_at",
              "approved_revision"
            ]
          },
          "source_monitoring": {
            "properties": {
              "monitoring_url": {
                "type": "string",
                "format": "uri"
              },
              "is_active": {
                "const": true
              }
            }
          },
          "benefits": {
            "properties": {
              "verification_status": {
                "const": "verified"
              }
            }
          },
          "documents": {
            "items": {
              "properties": {
                "verification_status": {
                  "const": "verified"
                }
              }
            }
          },
          "department": {
            "properties": {
              "official_portal": {
                "type": "string",
                "format": "uri"
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "status": {
            "const": "published"
          },
          "application_process": {
            "properties": {
              "statutory_fee_status": {
                "const": "verified"
              }
            },
            "required": [
              "statutory_fee_status"
            ]
          }
        },
        "required": [
          "status",
          "application_process"
        ]
      },
      "then": {
        "properties": {
          "application_process": {
            "properties": {
              "statutory_fee_inr": {
                "type": "number",
                "minimum": 0
              }
            },
            "required": [
              "statutory_fee_inr"
            ]
          }
        }
      }
    }
  ]
}
```

---

## 3. SQL Mapping & Round-Trip Contract

| JSON path | PostgreSQL mapping | Notes |
|---|---|---|
| `department.code/name_en/name_kn/official_portal` | `departments.code/name_en/name_kn/portal_url` | `official_portal` may be null in draft only. |
| `title.en/kn`, `summary.en/kn` | `schemes.title_en/title_kn/summary_en/summary_kn` | Preserve UTF-8 and both languages. |
| `benefits.type/amount_inr/frequency/description_en/description_kn/verification_status` | `schemes.benefit_type/benefit_amount_inr/frequency/benefits_en/benefits_kn/benefit_verification_status` | Null amount means unknown, never zero by default; publish only when benefit source review is verified. |
| `eligibility.*` | `scheme_criteria.*` | The `scheme_criteria.verification_status` must mirror `eligibility.verification_status`; support all criteria represented in JSON. |
| `documents[]` including `verification_status` | ordered rows in `scheme_documents` | Key by `(scheme_id, code)`; preserve alternatives, issuing authority, and verification state in both languages. Publish only when each required document row is verified. |
| `application_process.mode/official_portal_url/statutory_fee_* /processing_sla_days/steps_*/escalation_helpline` | `schemes.application_mode/official_portal_url/statutory_fee_inr/statutory_fee_status/statutory_fee_notes_*/processing_sla_days/application_steps_*/escalation_helpline` | Unknown values remain `NULL`/`unknown`; never coerce to free or zero. |
| `governance.*` | `schemes.gazette_notification_no/order_date/verification_date/created_by_officer_id/approved_by_reviewer_id/source_citation_url/next_review_due/content_revision/approved_revision/approved_at` | IDs come from actual auth/JWT workflow, never fixture UUIDs or client-supplied reviewer IDs. |
| `source_monitoring.monitoring_url/check_interval_hours/monitored_selector/last_checked_at/last_hash/is_active` | one or more `monitored_sources` rows | The published JSON contains the canonical evidence-monitoring source; database may hold multiple sources. `last_hash` is SHA-256 lowercase hex or null until first successful fetch. |

**Round-trip requirement:** The serializer must either include every field in the scheme JSON standard or intentionally document a lossless representation. Test SQL → JSON → schema validation → test database import with equality checks for governance revision, eligibility, fees, application steps, source hash and bilingual fields. The exact SQL-to-JSON serializer is not implemented by this document.

---

## 4. Four-Eyes Review & Publication Governance

To prevent a creator or compromised curator from approving their own changed content:
1. **Maker:** Creates the draft using their authenticated identity; `created_by_officer_id` is derived from the session, never from a request field.
2. **Checker:** A distinct authenticated reviewer with a trusted server-managed `app_metadata.role` of `reviewer` or `admin` reviews a specific `content_revision` against the cited primary document.
3. **Revision-bound approval:** The reviewer publishes through the narrow `publish_scheme(scheme_id, expected_revision)` server-side database function. The function locks the row, checks that the current revision still equals the reviewed revision, derives reviewer ID from `auth.uid()`, and rejects self-approval. Direct REST writes to status and approval fields are revoked.
4. **Any content change invalidates approval:** Updates to scheme columns or child tables (`scheme_criteria`, `scheme_documents`, application steps/source fields) increment the content revision and clear approval, returning a published scheme to `in_review`. The change and invalidation are written to append-only `scheme_audit_log`.
5. **Publication gate:** Published data must have valid primary-source provenance, verified eligibility and application process, verified fee status or explicit not-applicable status, approved revision, and complete Kannada/English user-facing content. JSON Schema checks are necessary but not sufficient; database checks and independent source review remain mandatory.
6. **Role governance:** Never trust `user_metadata` for roles. Only a trusted administrative path may alter `app_metadata.role`; audit role changes outside the scheme table.

## 5. Seed Data Policy — No Unverified Example Records

No machine-readable seed records for Gruha Lakshmi, Sandhya Suraksha, Raitha Siri, or any other named scheme are included in this specification. Earlier draft examples contained specific amounts, thresholds, document lists, fee claims, helplines, URLs, and synthetic user UUIDs that were not supported here by attached primary-source evidence. Keeping them—even with `status: "draft"`—could accidentally seed incorrect claims into the product. They have therefore been removed rather than treated as facts.

Before preparing a real record, the curator must collect and record:

- The current Government Order/Gazette/circular or authoritative department notification (document number, date, official URL, and saved evidence/version).
- Exact eligibility rules, exclusions, benefit amounts/frequency, required documents, application steps, fee and processing-time details, and any helpline—each only when the source explicitly supports it.
- Kannada and English translations reviewed by a human proficient in both languages.
- The real authenticated creator account and a different, real reviewer account; no placeholder/synthetic UUIDs in live data.
- A verified, exact approved host for monitoring. `last_hash` remains `null` until a successful fetch; hashes are lowercase SHA-256 hex.

Unknown values must remain `null`, `unknown`, or empty as allowed by this schema. Do not manufacture a G.O. number, URL, fee, eligibility rule, review identity, monitoring hash, or verification date. A record with unknown eligibility cannot be used by the eligibility engine or AI grounding and cannot pass the `published` schema condition.

### 5.1 Publication verification checklist

| Field group | Required evidence before publication |
|---|---|
| Scheme identity and sponsoring department | Current official department/notification source |
| Benefit and eligibility | Primary source explicitly states amount, frequency, eligibility, exclusions, and effective date |
| Documents and process | Current official application guidance or order |
| Fee and SLA | Specific service/route schedule; never infer a universal fee |
| Source monitoring URL | Exact host approved by maintainer and safely fetched over HTTPS |
| Creator/reviewer | Actual authenticated IDs, distinct identities, role verified server-side |
| Kannada/English parity | Human-reviewed translation and terminology check |
| Final status | Independent reviewer confirms the same current content revision being published |
