# -*- coding: utf-8 -*-
# Powered by Techvoot Solutions.
# © 2018 Techvoot Solutions. (<https://www.techvoot.com/>).
# See LICENSE file for full copyright & licensing details.

{
    'name': 'AI Copywriter / Description Enhancer',
    'version': '20.0.1.0',
    'category': 'Productivity',
    'summary': 'Enhance Char, Text, and HTML fields with AI-powered copy suggestions using OpenAI ChatGPT',
    'description': """
AI Copywriter / Description Enhancer
====================================
Improve and refine your description fields in Odoo using OpenAI ChatGPT. This module adds a smart AI Copywriter helper to Char, Text, and HTML fields, allowing users to quickly rewrite and improve content in various tones.

Key Features:
-------------
* **Tone Selection**: Generate suggestions with 6 custom modes (Correct, Shorten, Lengthen, Friendly, Professional, and Persuasive).
* **Multi-Language Detection**: The AI automatically detects the source language and provides the options in the exact same language (Gujarati, English, Hindi, French, Spanish, etc.).
* **OpenAI ChatGPT Integration**: Direct integration with your own OpenAI API keys (supports configurable models like gpt-4o-mini).
* **Simple Configuration**: Fast setup under General Settings > Integrations.
* **Seamless UI Integration**: Works with standard Text, Char, and HTML field widgets with a responsive modal interface.
    """,
    'author': 'Techvoot Solutions',
    'website': 'https://www.techvoot.com',
    'license': "OPL-1",
    'depends': [
        'base_setup',
        'web',
        'html_editor',
    ],
    'data': [
        'views/res_config_settings_views.xml',
        'security/ir.access.csv',
    ],
    'assets': {
        'web.assets_backend': [
            'tv_ai_description_enhancer/static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.css',
            'tv_ai_description_enhancer/static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.js',
            'tv_ai_description_enhancer/static/src/components/ai_copywriter_dialog/ai_copywriter_dialog.xml',
            'tv_ai_description_enhancer/static/src/views/fields/text_field_patch.js',
            'tv_ai_description_enhancer/static/src/views/fields/text_field_patch.xml',
            'tv_ai_description_enhancer/static/src/views/fields/html_field_patch.xml',
        ],
    },
    'installable': True,
    'application': False,
    'auto_install': False,
    'images': ['static/description/banner.gif'],
}
