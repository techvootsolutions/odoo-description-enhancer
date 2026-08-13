# -*- coding: utf-8 -*-

from odoo import fields, models

class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'


    openai_api_key = fields.Char(
        string='OpenAI API Key',
        config_parameter='tv_ai_description_enhancer.openai_api_key',
        help='Your OpenAI API Secret Key.'
    )
    openai_model = fields.Char(
        string='OpenAI Model',
        default='gpt-4o-mini',
        config_parameter='tv_ai_description_enhancer.openai_model',
        help='OpenAI Model to use (e.g. gpt-4o-mini, gpt-3.5-turbo).'
    )
