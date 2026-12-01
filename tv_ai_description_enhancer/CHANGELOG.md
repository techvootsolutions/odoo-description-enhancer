# Changelog - Odoo 19 → Odoo 20 Migration

## Overview
This document outlines all changes made to migrate the `tv_ai_description_enhancer` module from Odoo 19 to Odoo 20.

The official `odoo-bin upgrade_code` scripts shipped with Odoo 20 (`odoo/upgrade_code/`) were run on the module first, then every remaining usage of the Odoo base (`base_setup`, `web`, `html_editor`) was checked against the Odoo 20 sources and adapted by hand.

---

## 1. Module Version Update

**File**: `__manifest__.py`

- **Change**: Updated module version from `19.0.1.0` to `20.0.1.0`
- **Change**: `security/ir.model.access.csv` replaced by `security/ir.access.csv`
- **Change**: Added `html_editor` to the dependencies
- **Reason**: The JavaScript patches import `@html_editor/fields/html_field`; the dependency was implicit (`html_editor` is auto-installed)
- **Impact**: No functional change

---

## 2. Security: `ir.model.access` → `ir.access`

**Files**:
- `security/ir.model.access.csv` (removed)
- `security/ir.access.csv` (new)

**Changes**:
- Converted with the official `19.4-00-ir-access` upgrade script

**Reason**:
- Odoo 20 removed the `ir.model.access` and `ir.rule` models, replaced by the single `ir.access` model

**Impact**: Same permissions as before (internal users: full access on `ai.copywriter`)

**Code Example**:
```csv
# Before (Odoo 19)
id,name,model_id:id,group_id:id,perm_read,perm_write,perm_create,perm_unlink
access_ai_copywriter,ai.copywriter,model_ai_copywriter,base.group_user,1,1,1,1

# After (Odoo 20)
id,name,model_id,group_id/id,operation,domain
access_ai_copywriter,ai.copywriter,ai.copywriter,base.group_user,crud,
```

---

## 3. Deprecated / Removed Python API Changes

### 3.1 System Parameters

**File Modified**: `models/ai_copywriter.py`

**Changes**:
- `ir.config_parameter.get_param()` replaced by `get_str()`

**Reason**: `get_param` / `set_param` were removed in Odoo 20

**Impact**: Same values read (API key, model with `gpt-4o-mini` as default)

**Code Example**:
```python
# Before (Odoo 19)
get_param = self.env['ir.config_parameter'].sudo().get_param
openai_api_key = get_param('tv_ai_description_enhancer.openai_api_key', '')
openai_model = get_param('tv_ai_description_enhancer.openai_model', 'gpt-4o-mini')

# After (Odoo 20)
get_str = self.env['ir.config_parameter'].sudo().get_str
openai_api_key = get_str('tv_ai_description_enhancer.openai_api_key')
openai_model = get_str('tv_ai_description_enhancer.openai_model') or 'gpt-4o-mini'
```

---

## 4. JavaScript / OWL 3 Components

### 4.1 AI Copywriter Dialog

**Files Modified**:
- `static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.js`
- `static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.xml`

**Changes**:
- `static props = {...}` replaced by `props = useProps({...})` with `t` types
- `useState` replaced by `proxy` (official `owl3-migration` script)
- Template expressions prefixed with `this.`, `t-esc` replaced by `t-out`
- Removed the `/** @odoo-module **/` header

**Reason**: Odoo 20 uses OWL 3: components get their props from `useProps`, templates are evaluated on `this`

**Code Example**:
```javascript
// Before (Odoo 19)
import { Component, useState } from "@odoo/owl";
static props = {
    currentValue: { type: String, optional: true },
    onSelected: { type: Function },
    close: { type: Function },
};

// After (Odoo 20)
import { Component, proxy, t, useProps } from "@odoo/owl";
props = useProps({
    currentValue: t.string().optional(),
    onSelected: t.function(),
    close: t.function(),
});
```

### 4.2 Char / Text / HTML Field Patches

**Files Modified**:
- `static/src/views/fields/text_field_patch.js`
- `static/src/views/fields/text_field_patch.xml`
- `static/src/views/fields/html_field_patch.xml`

**Changes**:
- The editable element is taken from the field itself (`CharField.input()`, `TextField.textareaRef()`, `HtmlField.editor.editable`) instead of `component.el`
- The typing listener is also attached when the HTML editor is loaded (`onEditorLoad`)
- `shouldShowAiButton` reads the typed length, so the button follows the typing
- `editor.shared.history.addStep()` replaced by `editor.shared.history.commit()`
- Inherited templates use `this.shouldShowAiButton` / `this.onAiDescriptionOpen`
- HTML field xpath targets the editor `div` (`//div[@t-else='' and hasclass('h-100')]`)

**Reason**:
- OWL 3 components have no `el` property
- The history plugin method `addStep` is named `commit` in Odoo 20 (the old call raised an error after inserting a suggestion)
- Odoo 20 added a readonly code view `div.h-100` before the editor one in `html_editor.HtmlField`: the former xpath would have placed the button in the wrong element

**Impact**: The "AI" button is displayed on Char, Text and HTML fields with content, as before

---

## 5. Icons

**Files Modified**:
- `static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.xml`
- `static/src/views/fields/text_field_patch.xml`
- `static/src/views/fields/html_field_patch.xml`

**Changes**:
- Font Awesome icons replaced by Material Symbols (official `19.5-00-material-symbols-icons` script)
  - `fa fa-pencil` → `<i class="oi oi-filled" data-icon="edit"/>`
  - `fa fa-exclamation-triangle` → `<i class="oi" data-icon="warning"/>`

---

## 6. Views and Settings

**File**: `views/res_config_settings_views.xml`

**Status**: ✅ No changes required
- `block[@name='integration']` still exists in `base.res_config_settings_view_form` (defined by `base_setup`)
- `config_parameter` settings fields unchanged

---

## 7. Models

**Files**: `models/ai_copywriter.py`, `models/res_config_settings.py`

**Status**: ✅ Compatible with Odoo 20 (only the change of section 3)

---

## Summary of Breaking/Non-Breaking Changes

### Breaking Changes in Odoo 20 - All Addressed
1. ✅ `ir.model.access` - **FIXED** - Replaced with `ir.access`
2. ✅ `get_param()` - **FIXED** - Replaced with `get_str()`
3. ✅ OWL 3 (`useProps`, `proxy`, `this.` in templates, no `component.el`) - **FIXED**
4. ✅ `history.addStep()` - **FIXED** - Replaced with `history.commit()`
5. ✅ `html_editor.HtmlField` template structure - **FIXED** - xpath updated
6. ✅ Font Awesome icons - **FIXED** - Material Symbols

### Non-Breaking Changes - No Action Required
- Settings view and fields
- OpenAI API call and prompts
- Dialog CSS

---

## Testing Checklist

- [x] Module installation completes without errors
- [x] `ai.copywriter.generate_suggestions()` returns the expected messages (empty text, missing API key)
- [x] Settings default model (`gpt-4o-mini`)
- [x] JavaScript / XML files syntax

---

## Migration Notes

### For Developers
- Read system parameters with `get_str` / `get_bool` / `get_int` / `get_float`
- Declare access rights in `security/ir.access.csv`
- Write OWL 3 components (`useProps`, `this.` in templates); use the fields' refs instead of `el`

### For System Administrators
- Standard Odoo upgrade procedure; the OpenAI API key and model settings are kept

### For End Users
- No functional change, icons follow the Odoo 20 style

---

## References

- Odoo 20 upgrade scripts: `odoo/upgrade_code/` (`19.4-00-ir-access`, `19.5-00-material-symbols-icons`, `owl3-migration`)
- [Odoo 20 Documentation](https://www.odoo.com/documentation/master/)

---

## Version Information

- **Module**: tv_ai_description_enhancer
- **Previous Version**: 19.0.1.0
- **Current Version**: 20.0.1.0
- **Migration Date**: 2026-12-01
- **Status**: ✅ Complete
