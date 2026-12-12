# -*- coding: utf-8 -*-
"""
Feliz Natal!
"""
import base64
import math
import os
import random
import time
import tkinter as tk
import turtle
import unicodedata
from tkinter import font as tkfont, TclError, messagebox

try:
    from PIL import Image, ImageTk  # opcional: dá miniaturas mais suaves
except ImportError:
    Image = ImageTk = None

# ----------------------------------------------------------------- configuração
LARGURA, ALTURA = 800, 600
SEGMENTOS_POR_QUADRO = 3   
ATRASO = 0.03         
ATRASO_LETRA = 0.07        
FORMAS_POR_QUADRO = 1      
ATRASO_COR = 0.04          
COR_LINHA = "black"        
LIMITE_FORMA_GRANDE = 2500 
LARGURA_MAXIMA_TEXTO = 320 
ATRASO_ANIMACAO = 0.03     
NUM_FLOCOS = 80 

COR_FUNDO = "#0B1E3F"

FORMAS = [
    ('circ', 700, 75, 28, '#F5EFC2', None, 0),
    ('circ', 690, 66, 6, '#E3DCA6', None, 0),
    ('circ', 710, 85, 4, '#E3DCA6', None, 0),
    ('pol', [(60, 23), (62.1, 27.9), (67, 30), (62.1, 32.1), (60, 37), (57.9, 32.1), (53, 30), (57.9, 27.9)], '#FFE98A', None, 0),
    ('pol', [(150, 64), (151.8, 68.2), (156, 70), (151.8, 71.8), (150, 76), (148.2, 71.8), (144, 70), (148.2, 68.2)], '#FFE98A', None, 0),
    ('pol', [(235, 22), (237.4, 27.6), (243, 30), (237.4, 32.4), (235, 38), (232.6, 32.4), (227, 30), (232.6, 27.6)], '#FFE98A', None, 0),
    ('pol', [(250, 169), (251.8, 173.2), (256, 175), (251.8, 176.8), (250, 181), (248.2, 176.8), (244, 175), (248.2, 173.2)], '#FFE98A', None, 0),
    ('pol', [(360, 173), (362.1, 177.9), (367, 180), (362.1, 182.1), (360, 187), (357.9, 182.1), (353, 180), (357.9, 177.9)], '#FFE98A', None, 0),
    ('pol', [(450, 179), (451.8, 183.2), (456, 185), (451.8, 186.8), (450, 191), (448.2, 186.8), (444, 185), (448.2, 183.2)], '#FFE98A', None, 0),
    ('pol', [(540, 23), (542.1, 27.9), (547, 30), (542.1, 32.1), (540, 37), (537.9, 32.1), (533, 30), (537.9, 27.9)], '#FFE98A', None, 0),
    ('pol', [(640, 17), (642.4, 22.6), (648, 25), (642.4, 27.4), (640, 33), (637.6, 27.4), (632, 25), (637.6, 22.6)], '#FFE98A', None, 0),
    ('pol', [(760, 143), (762.1, 147.9), (767, 150), (762.1, 152.1), (760, 157), (757.9, 152.1), (753, 150), (757.9, 147.9)], '#FFE98A', None, 0),
    ('pol', [(300, 200), (301.5, 203.5), (305, 205), (301.5, 206.5), (300, 210), (298.5, 206.5), (295, 205), (298.5, 203.5)], '#FFE98A', None, 0),
    ('pol', [(760, 35), (761.5, 38.5), (765, 40), (761.5, 41.5), (760, 45), (758.5, 41.5), (755, 40), (758.5, 38.5)], '#FFE98A', None, 0),
    ('texto', 341, 152, '1', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 229, 94, '0', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 438, 110, '0', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 236, 98, '0', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 439, 148, '0', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 264, 167, '0', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 633, 112, '0', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 438, 159, '1', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 728, 233, '1', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 743, 272, '1', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 766, 201, '1', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 709, 269, '0', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 767, 102, '1', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 638, 88, '0', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 638, 267, '0', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 626, 261, '1', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 718, 157, '0', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 566, 88, '1', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 385, 160, '1', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 242, 177, '1', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 758, 89, '0', 15, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 629, 251, '1', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 491, 175, '1', 13, '#7FB3FF', True, 'middle', 'fundo'),
    ('texto', 661, 245, '0', 17, '#7FB3FF', True, 'middle', 'fundo'),
    ('circ', 615, 317, 3, '#FFFFFF', None, 0),
    ('circ', 772, 146, 3.5, '#FFFFFF', None, 0),
    ('circ', 518, 198, 3, '#FFFFFF', None, 0),
    ('circ', 434, 142, 2, '#FFFFFF', None, 0),
    ('circ', 762, 256, 3.5, '#FFFFFF', None, 0),
    ('circ', 683, 373, 3.5, '#FFFFFF', None, 0),
    ('circ', 747, 136, 2, '#FFFFFF', None, 0),
    ('circ', 783, 107, 3.5, '#FFFFFF', None, 0),
    ('circ', 529, 177, 3, '#FFFFFF', None, 0),
    ('circ', 720, 342, 3, '#FFFFFF', None, 0),
    ('circ', 463, 145, 3.5, '#FFFFFF', None, 0),
    ('circ', 690, 230, 2, '#FFFFFF', None, 0),
    ('circ', 379, 148, 3, '#FFFFFF', None, 0),
    ('circ', 503, 158, 2.5, '#FFFFFF', None, 0),
    ('circ', 436, 175, 3, '#FFFFFF', None, 0),
    ('circ', 744, 262, 2, '#FFFFFF', None, 0),
    ('circ', 239, 128, 2, '#FFFFFF', None, 0),
    ('circ', 420, 151, 3.5, '#FFFFFF', None, 0),
    ('circ', 722, 242, 2, '#FFFFFF', None, 0),
    ('circ', 709, 168, 3.5, '#FFFFFF', None, 0),
    ('circ', 232, 109, 3, '#FFFFFF', None, 0),
    ('circ', 648, 231, 2.5, '#FFFFFF', None, 0),
    ('circ', 360, 84, 3, '#FFFFFF', None, 0),
    ('circ', 462, 129, 3.5, '#FFFFFF', None, 0),
    ('circ', 677, 328, 3.5, '#FFFFFF', None, 0),
    ('circ', 709, 185, 2.5, '#FFFFFF', None, 0),
    ('circ', 355, 176, 2.5, '#FFFFFF', None, 0),
    ('circ', 691, 219, 2.5, '#FFFFFF', None, 0),
    ('circ', 714, 225, 2, '#FFFFFF', None, 0),
    ('circ', 475, 169, 2.5, '#FFFFFF', None, 0),
    ('circ', 321, 186, 3, '#FFFFFF', None, 0),
    ('circ', 742, 328, 2.5, '#FFFFFF', None, 0),
    ('circ', 737, 337, 3.5, '#FFFFFF', None, 0),
    ('circ', 522, 146, 2, '#FFFFFF', None, 0),
    ('circ', 240, 118, 2, '#FFFFFF', None, 0),
    ('circ', 657, 259, 2, '#FFFFFF', None, 0),
    ('circ', 647, 84, 2.5, '#FFFFFF', None, 0),
    ('circ', 543, 108, 3.5, '#FFFFFF', None, 0),
    ('circ', 276, 195, 2.5, '#FFFFFF', None, 0),
    ('circ', 670, 310, 3.5, '#FFFFFF', None, 0),
    ('lin', [(228, 120), (242, 120)], '#FFFFFF', 2),
    ('lin', [(235, 113), (235, 127)], '#FFFFFF', 2),
    ('lin', [(230, 115), (240, 125)], '#FFFFFF', 2),
    ('lin', [(230, 125), (240, 115)], '#FFFFFF', 2),
    ('lin', [(513, 175), (527, 175)], '#FFFFFF', 2),
    ('lin', [(520, 168), (520, 182)], '#FFFFFF', 2),
    ('lin', [(515, 170), (525, 180)], '#FFFFFF', 2),
    ('lin', [(515, 180), (525, 170)], '#FFFFFF', 2),
    ('lin', [(33, 40), (47, 40)], '#FFFFFF', 2),
    ('lin', [(40, 33), (40, 47)], '#FFFFFF', 2),
    ('lin', [(35, 35), (45, 45)], '#FFFFFF', 2),
    ('lin', [(35, 45), (45, 35)], '#FFFFFF', 2),
    ('lin', [(728, 215), (742, 215)], '#FFFFFF', 2),
    ('lin', [(735, 208), (735, 222)], '#FFFFFF', 2),
    ('lin', [(730, 210), (740, 220)], '#FFFFFF', 2),
    ('lin', [(730, 220), (740, 210)], '#FFFFFF', 2),
    ('lin', [(603, 385), (617, 385)], '#FFFFFF', 2),
    ('lin', [(610, 378), (610, 392)], '#FFFFFF', 2),
    ('lin', [(605, 380), (615, 390)], '#FFFFFF', 2),
    ('lin', [(605, 390), (615, 380)], '#FFFFFF', 2),
    ('pol', [(612, 492), (800, 480), (800, 600), (596, 600)], '#2E6FA7', None, 0),
    ('lin', [(625, 520), (640, 515), (655, 520), (670, 515), (685, 520), (700, 515), (715, 520), (730, 515), (745, 520), (760, 515), (775, 520), (790, 515)], '#9CC8EE', 2),
    ('lin', [(625, 545), (640, 540), (655, 545), (670, 540), (685, 545), (700, 540), (715, 545), (730, 540), (745, 545), (760, 540), (775, 545), (790, 540)], '#9CC8EE', 2),
    ('lin', [(625, 570), (640, 565), (655, 570), (670, 565), (685, 570), (700, 565), (715, 570), (730, 565), (745, 570), (760, 565), (775, 570), (790, 565)], '#9CC8EE', 2),
    ('lin', [(625, 592), (640, 587), (655, 592), (670, 587), (685, 592), (700, 587), (715, 592), (730, 587), (745, 592), (760, 587), (775, 592), (790, 587)], '#9CC8EE', 2),
    ('pol', [(0, 478), (70, 470), (150, 480), (240, 472), (330, 482), (420, 474), (500, 480), (570, 474), (612, 492), (596, 600), (0, 600)], '#F4F8FB', None, 0),
    ('lin', [(30, 520), (90, 514), (150, 522)], '#D6E4F0', 3),
    ('lin', [(230, 540), (300, 532), (380, 541)], '#D6E4F0', 3),
    ('lin', [(420, 565), (480, 558), (560, 566)], '#D6E4F0', 3),
    ('lin', [(40, 580), (110, 574), (170, 582)], '#D6E4F0', 3),
    ('lin', [(250, 585), (330, 579), (400, 586)], '#D6E4F0', 3),
    ('lin', [(0, 20), (100, 40), (200, 55), (300, 63), (400, 66), (500, 63), (600, 55), (700, 40), (800, 20)], '#0F5132', 3),
    ('circ', 0, 25, 5, '#C8102E', None, 0),
    ('circ', 33.3, 31.7, 5, '#F5B301', None, 0),
    ('circ', 66.7, 38.3, 5, '#2ECC71', None, 0),
    ('circ', 100, 45, 5, '#4DA3FF', None, 0),
    ('circ', 133.3, 50, 5, '#C8102E', None, 0),
    ('circ', 166.7, 55, 5, '#F5B301', None, 0),
    ('circ', 200, 60, 5, '#2ECC71', None, 0),
    ('circ', 233.3, 62.7, 5, '#4DA3FF', None, 0),
    ('circ', 266.7, 65.3, 5, '#C8102E', None, 0),
    ('circ', 300, 68, 5, '#F5B301', None, 0),
    ('circ', 333.3, 69, 5, '#2ECC71', None, 0),
    ('circ', 366.7, 70, 5, '#4DA3FF', None, 0),
    ('circ', 400, 71, 5, '#C8102E', None, 0),
    ('circ', 433.3, 70, 5, '#F5B301', None, 0),
    ('circ', 466.7, 69, 5, '#2ECC71', None, 0),
    ('circ', 500, 68, 5, '#4DA3FF', None, 0),
    ('circ', 533.3, 65.3, 5, '#C8102E', None, 0),
    ('circ', 566.7, 62.7, 5, '#F5B301', None, 0),
    ('circ', 600, 60, 5, '#2ECC71', None, 0),
    ('circ', 633.3, 55, 5, '#4DA3FF', None, 0),
    ('circ', 666.7, 50, 5, '#C8102E', None, 0),
    ('circ', 700, 45, 5, '#F5B301', None, 0),
    ('circ', 733.3, 38.3, 5, '#2ECC71', None, 0),
    ('circ', 766.7, 31.7, 5, '#4DA3FF', None, 0),
    ('lin', [(300, 63), (300, 96)], '#B8C2CC', 2),
    ('lin', [(300, 96), (300, 118), (297, 126), (290, 129), (285, 123), (286, 117)], '#E0E6EB', 4),
    ('lin', [(286, 117), (282, 120)], '#E0E6EB', 3),
    ('lin', [(400, 66), (400, 90)], '#B8C2CC', 2),
    ('circ', 400, 106, 16, '#C8102E', '#F5B301', 2),
    ('ret', 384, 103, 32, 5, '#F5B301', None, 0),
    ('texto', 400, 118, 'EI', 11, '#FFFFFF', True, 'middle', ''),
    ('lin', [(500, 63), (500, 88)], '#B8C2CC', 2),
    ('pol', [(486, 98), (514, 98), (520, 132), (480, 132)], '#EEF1F4', '#9AA7B2', 2),
    ('pol', [(492, 98), (508, 98), (505, 89), (495, 89)], '#EEF1F4', '#9AA7B2', 2),
    ('ret', 490, 96, 20, 4, '#6B4423', None, 0),
    ('texto', 500, 120, 'sal', 12, '#333333', True, 'middle', ''),
    ('lin', [(600, 55), (600, 84)], '#B8C2CC', 2),
    ('pol', [(587, 112), (592, 92), (608, 92), (613, 112)], '#F5B301', '#B8860B', 2),
    ('ret', 585, 111, 30, 4, '#B8860B', None, 0),
    ('circ', 600, 120, 4, '#B8860B', None, 0),
    ('pol', [(10, 405), (105, 255), (200, 405)], '#1E7B3A', None, 0),
    ('pol', [(27, 330), (105, 195), (183, 330)], '#23863F', None, 0),
    ('pol', [(47, 245), (105, 135), (163, 245)], '#2A9446', None, 0),
    ('pol', [(63, 170), (105, 92), (147, 170)], '#31A44E', None, 0),
    ('ret', 92, 405, 26, 48, '#6B4423', None, 0),
    ('pol', [(105, 69), (108.8, 78.7), (119.3, 79.4), (111.2, 86), (113.8, 96.1), (105, 90.5), (96.2, 96.1), (98.8, 86), (90.7, 79.4), (101.2, 78.7)], '#F5B301', '#C88A00', 1.5),
    ('lin', [(72, 150), (105, 161), (138, 150)], '#F5B301', 3),
    ('lin', [(58, 226), (105, 240), (152, 226)], '#F5B301', 3),
    ('lin', [(40, 308), (105, 325), (170, 308)], '#F5B301', 3),
    ('lin', [(22, 386), (105, 402), (188, 386)], '#F5B301', 3),
    ('circ', 85, 158, 5, '#C8102E', '#FFFFFF', 1),
    ('circ', 125, 157, 5, '#4DA3FF', '#FFFFFF', 1),
    ('circ', 70, 232, 6, '#4DA3FF', '#FFFFFF', 1),
    ('circ', 105, 218, 6, '#C8102E', '#FFFFFF', 1),
    ('circ', 142, 233, 6, '#F5B301', '#FFFFFF', 1),
    ('circ', 50, 313, 7, '#C8102E', '#FFFFFF', 1),
    ('circ', 88, 302, 7, '#F5B301', '#FFFFFF', 1),
    ('circ', 130, 306, 7, '#4DA3FF', '#FFFFFF', 1),
    ('circ', 165, 318, 7, '#C8102E', '#FFFFFF', 1),
    ('circ', 40, 388, 11, '#C8102E', '#FFFFFF', 1),
    ('texto', 40, 392, '1', 13, '#FFFFFF', True, 'middle', ''),
    ('circ', 88, 372, 11, '#4DA3FF', '#FFFFFF', 1),
    ('texto', 88, 376, '0', 13, '#FFFFFF', True, 'middle', ''),
    ('circ', 138, 384, 11, '#F5B301', '#FFFFFF', 1),
    ('texto', 138, 388, '1', 13, '#333333', True, 'middle', ''),
    ('circ', 178, 396, 11, '#C8102E', '#FFFFFF', 1),
    ('texto', 178, 400, '0', 13, '#FFFFFF', True, 'middle', ''),
    ('ret', 126, 432, 42, 38, '#C8102E', '#8B0A1F', 1.5),
    ('ret', 143, 432, 8, 38, '#F5B301', None, 0),
    ('ret', 126, 447, 42, 8, '#F5B301', None, 0),
    ('circ', 143, 428, 5, '#F5B301', None, 0),
    ('circ', 152, 428, 5, '#F5B301', None, 0),
    ('ret', 62, 444, 34, 26, '#4DA3FF', '#1F5FA8', 1.5),
    ('ret', 75, 444, 8, 26, '#FFFFFF', None, 0),
    ('ret', 62, 453, 34, 7, '#FFFFFF', None, 0),
    ('ret', 215, 222, 370, 150, '#C8102E', '#F5B301', 5),
    ('ret', 224, 231, 352, 132, None, '#F6D365', 1.5),
    ('texto', 400, 268, 'Menos bugs,', 26, '#FFFFFF', True, 'middle', 'meio'),
    ('texto', 400, 302, 'mais copos e muita Faina.', 26, '#FFFFFF', True, 'middle', 'meio'),
    ('texto', 400, 352, 'Feliz Natal!', 40, '#F5B301', True, 'middle', 'meio'),
    ('pol', [(195, 226), (211, 213), (217, 224), (205, 233)], '#1E8B3A', '#0F5132', 1),
    ('pol', [(235, 226), (219, 213), (213, 224), (225, 233)], '#1E8B3A', '#0F5132', 1),
    ('circ', 211, 226, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 219, 226, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 215, 232, 4, '#B00020', '#FFFFFF', 1),
    ('pol', [(565, 226), (581, 213), (587, 224), (575, 233)], '#1E8B3A', '#0F5132', 1),
    ('pol', [(605, 226), (589, 213), (583, 224), (595, 233)], '#1E8B3A', '#0F5132', 1),
    ('circ', 581, 226, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 589, 226, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 585, 232, 4, '#B00020', '#FFFFFF', 1),
    ('pol', [(195, 376), (211, 363), (217, 374), (205, 383)], '#1E8B3A', '#0F5132', 1),
    ('pol', [(235, 376), (219, 363), (213, 374), (225, 383)], '#1E8B3A', '#0F5132', 1),
    ('circ', 211, 376, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 219, 376, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 215, 382, 4, '#B00020', '#FFFFFF', 1),
    ('pol', [(565, 376), (581, 363), (587, 374), (575, 383)], '#1E8B3A', '#0F5132', 1),
    ('pol', [(605, 376), (589, 363), (583, 374), (595, 383)], '#1E8B3A', '#0F5132', 1),
    ('circ', 581, 376, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 589, 376, 4, '#B00020', '#FFFFFF', 1),
    ('circ', 585, 382, 4, '#B00020', '#FFFFFF', 1),
    ('pol', [(575, 170), (625, 170), (617, 192), (583, 192)], '#C8102E', '#8B0A1F', 1.5),
    ('lin', [(625, 170), (631, 163)], '#C8102E', 3),
    ('lin', [(570, 198), (625, 198), (633, 189)], '#F5B301', 3),
    ('lin', [(585, 192), (585, 198)], '#F5B301', 2),
    ('lin', [(610, 192), (610, 198)], '#F5B301', 2),
    ('circ', 579, 164, 8, '#6B4423', None, 0),
    ('circ', 597, 162, 6, '#F2C9A0', None, 0),
    ('pol', [(591, 160), (603, 160), (605, 148)], '#C8102E', None, 0),
    ('circ', 605, 147, 3, '#FFFFFF', None, 0),
    ('ret', 590, 167, 18, 5, '#C8102E', None, 0),
    ('lin', [(625, 176), (655, 176)], '#B8C2CC', 2),
    ('ret', 655, 170, 28, 12, '#6B4423', None, 0),
    ('circ', 690, 164, 5, '#6B4423', None, 0),
    ('lin', [(679, 172), (688, 166)], '#6B4423', 6),
    ('lin', [(689, 160), (686, 150)], '#6B4423', 2),
    ('lin', [(689, 160), (695, 151)], '#6B4423', 2),
    ('circ', 695, 165, 2.5, '#C8102E', None, 0),
    ('lin', [(659, 182), (657, 192)], '#6B4423', 2),
    ('lin', [(665, 182), (663, 192)], '#6B4423', 2),
    ('lin', [(675, 182), (677, 192)], '#6B4423', 2),
    ('lin', [(680, 182), (683, 192)], '#6B4423', 2),
    ('pol', [(290, 436), (262, 480), (318, 480)], '#F8F8F8', '#9AA7B2', 2),
    ('pol', [(290, 436), (318, 480), (294, 480)], '#DCE5EC', None, 0),
    ('pol', [(325, 456), (308, 480), (342, 480)], '#F8F8F8', '#9AA7B2', 2),
    ('pol', [(325, 456), (342, 480), (329, 480)], '#DCE5EC', None, 0),
    ('pol', [(218, 416), (246, 416), (254, 478), (210, 478)], '#111111', None, 0),
    ('pol', [(226, 416), (238, 416), (232, 432)], '#FFFFFF', None, 0),
    ('circ', 232, 404, 9, '#F2C9A0', None, 0),
    ('circ', 229, 403, 1.2, '#111111', None, 0),
    ('circ', 235, 403, 1.2, '#111111', None, 0),
    ('lin', [(229, 408), (232, 410), (235, 408)], '#8B4A2B', 1.5),
    ('pol', [(223, 401), (241, 401), (247, 381)], '#C8102E', None, 0),
    ('ret', 222, 398, 20, 5, '#FFFFFF', None, 0),
    ('circ', 248, 380, 4, '#FFFFFF', None, 0),
    ('circ', 368, 445, 10, '#7A2E1F', None, 0),
    ('circ', 368, 431, 5, '#4A1A10', None, 0),
    ('circ', 364, 445, 2, '#D9A066', None, 0),
    ('circ', 372, 449, 2, '#D9A066', None, 0),
    ('lin', [(358, 441), (348, 436)], '#4A1A10', 2),
    ('lin', [(358, 446), (347, 446)], '#4A1A10', 2),
    ('lin', [(358, 451), (349, 457)], '#4A1A10', 2),
    ('lin', [(378, 441), (388, 436)], '#4A1A10', 2),
    ('lin', [(378, 446), (389, 446)], '#4A1A10', 2),
    ('lin', [(378, 451), (387, 457)], '#4A1A10', 2),
    ('lin', [(366, 427), (361, 419)], '#4A1A10', 2),
    ('lin', [(370, 427), (375, 419)], '#4A1A10', 2),
    ('circ', 368, 441, 24, None, '#C8102E', 5),
    ('lin', [(351, 424), (385, 458)], '#C8102E', 5),
    ('ret', 405, 405, 100, 64, '#0D1117', '#9AA7B2', 3),
    ('texto', 413, 424, 'bugs = 0', 11, '#4ADE80', True, 'start', ''),
    ('texto', 413, 440, 'copos += 1', 11, '#F5B301', True, 'start', ''),
    ('texto', 413, 456, 'Faina()', 11, '#7FD4FF', True, 'start', ''),
    ('pol', [(392, 469), (518, 469), (526, 481), (384, 481)], '#B8C2CC', '#6B7785', 2),
    ('ret', 437, 472, 36, 5, '#8C97A3', None, 0),
    ('pol', [(500, 383), (485, 408), (512, 408)], '#C8102E', None, 0),
    ('ret', 483, 405, 30, 6, '#FFFFFF', None, 0),
    ('circ', 500, 381, 5, '#FFFFFF', None, 0),
    ('ret', 532, 430, 20, 38, '#F2A900', '#8A5A00', 2),
    ('ret', 524, 438, 8, 20, None, '#8A5A00', 3),
    ('circ', 536, 430, 6, '#FFFFFF', None, 0),
    ('circ', 543, 427, 7, '#FFFFFF', None, 0),
    ('circ', 549, 430, 6, '#FFFFFF', None, 0),
    ('lin', [(537, 438), (537, 462)], '#FFE7A0', 2),
    ('ret', 558, 430, 20, 38, '#F2A900', '#8A5A00', 2),
    ('ret', 578, 438, 8, 20, None, '#8A5A00', 3),
    ('circ', 562, 430, 6, '#FFFFFF', None, 0),
    ('circ', 569, 427, 7, '#FFFFFF', None, 0),
    ('circ', 575, 430, 6, '#FFFFFF', None, 0),
    ('lin', [(563, 438), (563, 462)], '#FFE7A0', 2),
    ('pol', [(610, 490), (630, 526), (765, 526), (790, 455), (778, 455), (750, 497), (645, 497), (628, 490)], '#F2C230', '#8A6A00', 2),
    ('ret', 636, 508, 124, 8, '#C8102E', None, 0),
    ('ret', 640, 517, 120, 5, '#2E6FA7', None, 0),
    ('ret', 698, 405, 5, 92, '#6B4423', None, 0),
    ('pol', [(703, 410), (703, 492), (768, 492)], '#FFF4D6', '#C9B27C', 2),
    ('texto', 724, 474, 'EI', 24, '#C8102E', True, 'middle', ''),
    ('pol', [(700, 405), (700, 420), (724, 412)], '#C8102E', None, 0),
    ('lin', [(701, 407), (745, 432), (789, 456)], '#0F5132', 2),
    ('lin', [(701, 407), (655, 448), (612, 489)], '#0F5132', 2),
    ('circ', 723, 419, 4, '#C8102E', None, 0),
    ('circ', 745, 432, 4, '#F5B301', None, 0),
    ('circ', 767, 444, 4, '#2ECC71', None, 0),
    ('circ', 787, 455, 4, '#4DA3FF', None, 0),
    ('circ', 678, 428, 4, '#F5B301', None, 0),
    ('circ', 655, 448, 4, '#C8102E', None, 0),
    ('circ', 634, 468, 4, '#2ECC71', None, 0),
    ('circ', 614, 487, 4, '#4DA3FF', None, 0),
]

# ----------------------------------------------------------------- utilitários
tela = None
caneta = None
seta = None
_contador = 0


def P(x, y):
    """Coordenadas da imagem -> coordenadas da turtle (origem ao centro, y para cima)."""
    return (x - LARGURA / 2, ALTURA / 2 - y)


def pontos(f):
    """Devolve (lista de pontos em coordenadas turtle, é_fechada)."""
    tipo = f[0]
    if tipo == "ret":
        _, x, y, w, h = f[:5]
        return [P(x, y), P(x + w, y), P(x + w, y + h), P(x, y + h)], True
    if tipo == "circ":
        _, cx, cy, r = f[:4]
        n = max(12, min(48, int(r * 1.3) + 10))
        return [P(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n))
                for i in range(n)], True
    if tipo == "pol":
        return [P(x, y) for x, y in f[1]], True
    return [P(x, y) for x, y in f[1]], False  # "lin"


def preenchimento(f):
    t = f[0]
    return f[5] if t == "ret" else f[4] if t == "circ" else f[2] if t == "pol" else None


def cor_traco(f):
    t = f[0]
    return f[6] if t == "ret" else f[5] if t == "circ" else f[3] if t == "pol" else f[2]


def esp_traco(f):
    t = f[0]
    return f[7] if t == "ret" else f[6] if t == "circ" else f[4] if t == "pol" else f[3]


def caixa(f):
    pts, _ = pontos(f)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    return (min(xs), min(ys), max(xs), max(ys))


def larg_linha(f, cx):
    """Espessura da linha preta da fase 1 (fina nas formas pequenas)."""
    if f[0] == "lin":
        return 1 if esp_traco(f) <= 3 else 2
    return 1 if min(cx[2] - cx[0], cx[3] - cx[1]) < 14 else 2


def sobrepoe(a, b):
    return not (a[2] < b[0] or b[2] < a[0] or a[3] < b[1] or b[3] < a[1])


def atualizar(pausa=ATRASO):
    seta.goto(caneta.position())
    tela.update()
    time.sleep(pausa)


def passo():
    """Conta uma linha desenhada e atualiza o ecrã de vez em quando."""
    global _contador
    _contador += 1
    if _contador >= SEGMENTOS_POR_QUADRO:
        _contador = 0
        atualizar()


def caminho(pts, cor, larg, fundo=None, fechar=False, animar=True):
    caneta.penup()
    caneta.goto(pts[0])
    caneta.pensize(larg)
    caneta.pencolor(cor)
    if fundo:
        caneta.fillcolor(fundo)
        caneta.begin_fill()
    caneta.pendown()
    for p in pts[1:]:
        caneta.goto(p)
        if animar:
            passo()
    if fechar:
        caneta.goto(pts[0])
        if animar:
            passo()
    if fundo:
        caneta.end_fill()
    caneta.penup()


def fonte(tamanho, negrito):
    # tamanho negativo = pixels (assim o texto tem o mesmo tamanho em qualquer sistema)
    return ("Arial", -int(tamanho), "bold" if negrito else "normal")


def escrever(x, y, texto, tamanho, cor, negrito, alinhamento):
    caneta.penup()
    caneta.goto(P(x, y + 0.22 * tamanho))  # a turtle posiciona o texto pela base (com descendentes)
    caneta.pencolor(cor)
    caneta.write(texto, align="center" if alinhamento == "middle" else "left",
                 font=fonte(tamanho, negrito))


def escrever_a_maquina(f):
    """Escreve o texto letra a letra (preto, fase 1)."""
    _, x, y, texto, tamanho, _cor, negrito, alinhamento, _etq = f
    try:
        medidor = tkfont.Font(root=tela.getcanvas(), family="Arial", size=-int(tamanho),
                              weight="bold" if negrito else "normal")
        total = medidor.measure(texto)
    except TclError:
        medidor = None
    if medidor is None:
        escrever(x, y, texto, tamanho, COR_LINHA, negrito, alinhamento)
        atualizar()
        return
    x0 = x - total / 2 if alinhamento == "middle" else x
    for i, letra in enumerate(texto):
        if letra != " ":
            escrever(x0 + medidor.measure(texto[:i]), y, letra, tamanho, COR_LINHA, negrito, "start")
        atualizar(ATRASO_LETRA)


# ----------------------------------------------------------------- fase 1: linhas
def contorno(f, caixas_i, fundo_branco=True, animar=True):
    if f[0] == "texto":
        escrever(f[1], f[2], f[3], f[4], COR_LINHA, f[6], f[7])
        return
    pts, fechada = pontos(f)
    fundo = "white" if (fundo_branco and preenchimento(f)) else None
    caminho(pts, COR_LINHA, larg_linha(f, caixas_i), fundo, fechada, animar)


# ----------------------------------------------------------------- fase 2: cores
def colorir(f, cx):
    if f[0] == "texto":
        escrever(f[1], f[2], f[3], f[4], f[5], f[6], f[7])
        return
    pts, fechada = pontos(f)
    fundo = preenchimento(f)
    w1 = larg_linha(f, cx)
    if cor_traco(f):
        cor, larg = cor_traco(f), max(esp_traco(f), w1 + 1)
    elif fundo:
        cor, larg = fundo, (w1 + 1 if w1 == 2 else 1)
    else:
        return
    caminho(pts, cor, larg, fundo, fechada, animar=False)


# ----------------------------------------------------------------- texto do meio: ajuste de largura
def ajustar_texto_do_meio():
    """Reduz o tamanho de cada linha do texto do meio, se for preciso, para caber no quadro vermelho."""
    for i, f in enumerate(FORMAS):
        if f[0] == "texto" and f[8] == "meio":
            tam = f[4]
            try:
                while tam > 8:
                    medidor = tkfont.Font(root=tela.getcanvas(), family="Arial", size=-int(tam),
                                          weight="bold" if f[6] else "normal")
                    if medidor.measure(f[3]) <= LARGURA_MAXIMA_TEXTO:
                        break
                    tam -= 1
            except TclError:
                pass
            FORMAS[i] = f[:4] + (tam,) + f[5:]


# ----------------------------------------------------------------- fase 3: animações
LUZES = ["#C8102E", "#F5B301", "#2ECC71", "#4DA3FF"]


def caixa_img(f):
    """Caixa (x0, y0, x1, y1) de uma forma, em coordenadas da imagem."""
    t = f[0]
    if t == "ret":
        return (f[1], f[2], f[1] + f[3], f[2] + f[4])
    if t == "circ":
        return (f[1] - f[3], f[2] - f[3], f[1] + f[3], f[2] + f[3])
    if t == "texto":
        return (f[1], f[2], f[1], f[2])
    xs = [p[0] for p in f[1]]
    ys = [p[1] for p in f[1]]
    return (min(xs), min(ys), max(xs), max(ys))


def dentro(f, r):
    c = caixa_img(f)
    return c[0] >= r[0] and c[1] >= r[1] and c[2] <= r[2] and c[3] <= r[3]


def transformar(f, tf):
    """Aplica uma transformação de pontos (x, y) -> (x, y) a uma forma. Retângulos passam a polígonos."""
    t = f[0]
    if t == "ret":
        _, x, y, w, h, fundo, traco, esp = f
        return ("pol", [tf(x, y), tf(x + w, y), tf(x + w, y + h), tf(x, y + h)], fundo, traco, esp)
    if t == "circ":
        nx, ny = tf(f[1], f[2])
        return ("circ", nx, ny) + f[3:]
    if t == "pol":
        return ("pol", [tf(x, y) for x, y in f[1]]) + f[2:]
    if t == "lin":
        return ("lin", [tf(x, y) for x, y in f[1]]) + f[2:]
    nx, ny = tf(f[1], f[2])
    return ("texto", nx, ny) + f[3:]


def rotacao(px, py, ang, dx=0.0, dy=0.0):
    """Rotação de 'ang' radianos em torno de (px, py), seguida de uma translação (dx, dy)."""
    c, s = math.cos(ang), math.sin(ang)

    def tf(x, y):
        return (px + (x - px) * c - (y - py) * s + dx, py + (x - px) * s + (y - py) * c + dy)
    return tf


def escala(cx, cy, k):
    return lambda x, y: (cx + (x - cx) * k, cy + (y - cy) * k)


def desenhar(tt, f):
    """Desenha uma forma já pintada (com a tartaruga 'tt'), sem animação nem contorno preto."""
    if f[0] == "texto":
        tt.penup()
        tt.goto(P(f[1], f[2] + 0.22 * f[4]))
        tt.pencolor(f[5])
        tt.write(f[3], align="center" if f[7] == "middle" else "left", font=fonte(f[4], f[6]))
        return
    if f[0] == "circ" and not f[5] and f[4]:
        tt.penup()
        tt.goto(P(f[1], f[2]))
        tt.dot(2 * f[3], f[4])
        return
    pts, fechada = pontos(f)
    fundo = preenchimento(f)
    cor = cor_traco(f) or fundo
    if not cor:
        return
    tt.penup()
    tt.goto(pts[0])
    tt.pensize(esp_traco(f) if cor_traco(f) else 1)
    tt.pencolor(cor)
    if fundo:
        tt.fillcolor(fundo)
        tt.begin_fill()
    tt.pendown()
    for p in pts[1:]:
        tt.goto(p)
    if fechada:
        tt.goto(pts[0])
    if fundo:
        tt.end_fill()
    tt.penup()


def nova_tartaruga():
    tt = turtle.Turtle()
    tt.hideturtle()
    tt.speed(0)
    tt.penup()
    return tt


def animar():
    """Anima a imagem já pintada: neve, mar, barco, trenó, luzes, estrelas, enfeites a balançar..."""
    # ---- elementos animados, apanhados da lista de formas (pelas suas posições e cores)
    agua = next(f for f in FORMAS if f[0] == "pol" and f[2] == "#2E6FA7")
    barco = [f for f in FORMAS if dentro(f, (604, 395, 800, 530)) and not (f[0] == "lin" and f[2] == "#9CC8EE")]
    treno = [f for f in FORMAS if dentro(f, (566, 142, 702, 202))]
    estrelas = [f for f in FORMAS if f[0] == "pol" and len(f[1]) == 8 and f[2] == "#FFE98A"]
    estrela_arvore = next(f for f in FORMAS if f[0] == "pol" and len(f[1]) == 10 and f[2] == "#F5B301")
    bulbos = [f for f in FORMAS if f[0] == "circ" and f[3] == 5 and f[5] is None and f[2] < 80 and f[4] in LUZES]
    enfeites = [f for f in FORMAS if f[0] == "circ" and f[5] == "#FFFFFF" and 5 <= f[3] <= 7 and f[4] in LUZES]
    pendentes = []  # (formas, ponto de suspensão, rectângulo a limpar)
    for regiao, pivo in [((278, 60, 308, 134), (300, 63)), ((382, 62, 418, 126), (400, 66)),
                         ((476, 60, 524, 136), (500, 63)), ((583, 52, 617, 126), (600, 55))]:
        grupo = [f for f in FORMAS if dentro(f, regiao) and not (f[0] == "circ" and f[3] == 5 and f[5] is None)]
        pendentes.append((grupo, pivo, (regiao[0] - 2, pivo[1] + 8, regiao[2] + 2, regiao[3] + 4)))
    try:
        larg_cursor = tkfont.Font(root=tela.getcanvas(), family="Arial", size=-11, weight="bold").measure("Faina()")
    except TclError:
        larg_cursor = 44

    # ---- apagar (a azul-noite / água) o que vai passar a mexer, para não ficar uma cópia parada
    fundo_fixo = nova_tartaruga()
    r = (566, 142, 702, 202)
    desenhar(fundo_fixo, ("pol", [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], COR_FUNDO, None, 0))
    for _, _, r in pendentes:
        desenhar(fundo_fixo, ("pol", [(r[0], r[1]), (r[2], r[1]), (r[2], r[3]), (r[0], r[3])], COR_FUNDO, None, 0))
    desenhar(fundo_fixo, ("pol", [(604, 395), (800, 395), (800, 482), (612, 493), (604, 488.6)], COR_FUNDO, None, 0))
    desenhar(fundo_fixo, agua)

    t_estrelas, t_luzes, t_bolhas = nova_tartaruga(), nova_tartaruga(), nova_tartaruga()
    t_pendentes, t_mar, t_treno, t_neve = (nova_tartaruga(), nova_tartaruga(), nova_tartaruga(),
                                           nova_tartaruga())

    flocos = []
    for _ in range(NUM_FLOCOS):
        tam = random.choice([2, 3, 3, 4, 5])
        flocos.append([random.uniform(0, LARGURA), random.uniform(-30, ALTURA - 40), tam,
                       0.8 + 0.35 * tam, random.uniform(0, 6.28), random.uniform(470, 596)])

    fr = 0
    while True:
        # estrelas a cintilar + estrela da árvore a pulsar
        if fr % 3 == 0:
            t_estrelas.clear()
            for i, f in enumerate(estrelas):
                xs = [p[0] for p in f[1]]
                ys = [p[1] for p in f[1]]
                k = 1 + 1.0 * max(0, math.sin(fr * 0.11 + i * 1.3)) ** 3
                if k > 1.08:
                    tf = escala((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, k)
                    desenhar(t_estrelas, transformar(("pol", f[1], "#FFF6C8", None, 0), tf))
            xs = [p[0] for p in estrela_arvore[1]]
            ys = [p[1] for p in estrela_arvore[1]]
            tf = escala((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, 1 + 0.22 * abs(math.sin(fr * 0.07)))
            desenhar(t_estrelas, transformar(("pol", estrela_arvore[1], "#FFE066", "#C88A00", 1.5), tf))

        # luzes da guirlanda e da árvore a piscar
        if fr % 2 == 0:
            t_luzes.clear()
            for k, f in enumerate(bulbos):
                desenhar(t_luzes, f[:4] + (LUZES[(k + fr // 10) % 4],) + f[5:])
            for k, f in enumerate(enfeites):
                desenhar(t_luzes, f[:4] + (LUZES[(k * 2 + fr // 14) % 4],) + f[5:])

        # bolhas a subir nos copos e cursor do portátil a piscar
        if fr % 3 == 0:
            t_bolhas.clear()
            for mx in (532, 558):
                for b in range(3):
                    y = 466 - ((fr * 0.7 + b * 11 + mx) % 32)
                    x = mx + 5 + b * 5 + 1.5 * math.sin(fr * 0.15 + b)
                    desenhar(t_bolhas, ("circ", x, y, 1.6, "#FFE7A0", None, 0))
            if (fr // 12) % 2 == 0:
                desenhar(t_bolhas, ("ret", 413 + larg_cursor + 3, 447, 6, 10, "#4ADE80", None, 0))

        # enfeites pendurados a balançar
        if fr % 2 == 0:
            t_pendentes.clear()
            for gi, (grupo, pivo, _) in enumerate(pendentes):
                tf = rotacao(pivo[0], pivo[1], 0.13 * math.sin(fr * 0.08 + gi * 1.1))
                for f in grupo:
                    desenhar(t_pendentes, transformar(f, tf))

        # mar a mexer e barco a subir e descer
        t_mar.clear()
        for k, yb in enumerate((503, 520, 545, 570, 590)):
            sentido = 1 if k % 2 == 0 else -1
            pts = [P(xi, yb - 2.5 + 2.8 * math.sin(2 * math.pi * xi / 30 + sentido * fr * 0.13 + k * 1.7))
                   for xi in range(622, 799, 6)]
            t_mar.penup()
            t_mar.goto(pts[0])
            t_mar.pencolor("#9CC8EE")
            t_mar.pensize(2)
            t_mar.pendown()
            for p in pts[1:]:
                t_mar.goto(p)
            t_mar.penup()
        tf = rotacao(700, 515, 0.05 * math.sin(fr * 0.07 + 0.8), 0, 5 * math.sin(fr * 0.07))
        for k, f in enumerate(barco):
            if f[0] == "circ" and f[3] == 4 and f[5] is None and f[4] in LUZES:
                f = f[:4] + (LUZES[(k + fr // 12) % 4],) + f[5:]
            desenhar(t_mar, transformar(f, tf))

        # Pai Natal e rena a voar pelo céu
        t_treno.clear()
        desloc = ((fr * 2.4 + 700) % 933) - 700
        tf = rotacao(633, 172, 0.06 * math.sin(fr * 0.06), desloc, 9 * math.sin(fr * 0.05))
        for f in treno:
            desenhar(t_treno, transformar(f, tf))

        # neve a cair (por cima de tudo)
        t_neve.clear()
        for fl in flocos:
            fl[1] += fl[3]
            fl[0] += math.sin(fl[4] + fl[1] * 0.03) * 0.7
            if fl[1] > fl[5]:
                fl[0], fl[1], fl[5] = random.uniform(0, LARGURA), random.uniform(-30, -5), random.uniform(470, 596)
            t_neve.goto(P(fl[0], fl[1]))
            t_neve.dot(fl[2], "white")

        tela.update()
        time.sleep(ATRASO_ANIMACAO)
        fr += 1


def principal():
    global tela, caneta, seta
    tela = turtle.Screen()
    tela.setup(LARGURA + 30, ALTURA + 50)
    tela.screensize(LARGURA, ALTURA)
    tela.title("Feliz Natal!")
    tela.bgcolor("white")
    tela.tracer(0)
    ajustar_texto_do_meio()

    caneta = turtle.Turtle()
    caneta.hideturtle()
    caneta.speed(0)
    caneta.penup()
    seta = turtle.Turtle()
    seta.penup()
    seta.shape("turtle")
    seta.shapesize(0.9)
    seta.color("#2E7D32", "#81C784")
    seta.speed(0)

    caixas = [None if f[0] == "texto" else caixa(f) for f in FORMAS]

    # FASE 1: todas as linhas, o texto do meio no fim
    for f, cx in zip(FORMAS, caixas):
        if f[0] == "texto" and f[8] in ("meio", "fundo"):
            continue
        contorno(f, cx)
    atualizar()
    time.sleep(0.6)
    for f in FORMAS:
        if f[0] == "texto" and f[8] == "meio":
            escrever_a_maquina(f)
    time.sleep(1.2)

    # FASE 2: as cores, nas suas posições (pela ordem de empilhamento)
    tela.bgcolor(COR_FUNDO)
    atualizar(0.8)
    n = 0
    for i, f in enumerate(FORMAS):
        colorir(f, caixas[i])
        cx = caixas[i]
        if cx and preenchimento(f) and (cx[2] - cx[0]) * (cx[3] - cx[1]) >= LIMITE_FORMA_GRANDE:
            # a cor desta forma cobre linhas de formas que estão por cima: repô-las
            for j in range(i + 1, len(FORMAS)):
                if caixas[j] and sobrepoe(cx, caixas[j]):
                    contorno(FORMAS[j], caixas[j], fundo_branco=False, animar=False)
        n += 1
        if n >= FORMAS_POR_QUADRO:
            n = 0
            atualizar(ATRASO_COR)
    seta.hideturtle()
    tela.update()
    animar()
    turtle.done()


# ----------------------------------------------------------------- desafio: encontrar os 11 trajados
IMAGEM_DESAFIO = "minijogo.png"  # tem de estar na mesma pasta que este programa
LARGURA_PUZZLE = 1800  # largura da imagem do desafio em "unidades da imagem" (a imagem pode ter o dobro dos pixéis)
_TRAJADOS = "MTYwLjAsNDExLjgsMjIuMjs1MjAuMCw5NTMuNCwzNS42Ozc2MC4wLDU3Ny43LDI2LjM7MTMzMC4wLDY5NC44LDI5LjI7MTYwMC4wLDQ4OS45LDI0LjE7MTcyMC4wLDkxOS4yLDM0Ljg7MzgwLjAsNzYzLjEsMzAuOTsxMTIwLjAsODUwLjksMzMuMTsxNDcwLjAsNjE2LjcsMjcuMzs5MC4wLDg3NS4zLDMzLjc7MTAxOS4wLDMwNy4wLDIxLjA="  # posições (x, y, raio) dos 11 trajados, codificadas


def _posicoes_trajados():
    dados = base64.b64decode(_TRAJADOS).decode("ascii")
    return [tuple(float(v) for v in parte.split(",")) for parte in dados.split(";")]


# Quem é cada trajado: nome do ficheiro da foto (sem .png), pela mesma ordem das posições acima.
# O nome que aparece vem do ficheiro: "Mestre_Machado" -> "Encontraste Mestre Machado".
# As fotos têm de estar na mesma pasta que este programa (ou numa subpasta chamada "fotos").
FOTOS = ["Salineira_Mariana", "Marnoto_Barreira", "Marnoto_Sid", "Mestre_Machado", "Mestre_Panças", "Mestre_Rita",
         "Mestre_Roldão", "Mestre_Varela", "Moça_Neiis", "Moço_Cálix", "Moço_Xuta"]
LADO_MINIATURA = 56  # tamanho (px) da foto pequena que aparece por cima do trajado, com o zoom normal (x1)


def _procurar_foto(pasta, nome):
    """Procura 'nome.png' na pasta do programa ou em 'fotos' (sem depender de maiúsculas nem de acentos compostos)."""
    alvo = unicodedata.normalize("NFC", nome + ".png").lower()
    for sub in ("", "fotos"):
        diretorio = os.path.join(pasta, sub)
        if os.path.isdir(diretorio):
            for f in os.listdir(diretorio):
                if unicodedata.normalize("NFC", f).lower() == alvo:
                    return os.path.join(diretorio, f)
    return None


def _miniatura(caminho, lado):
    """Foto reduzida para caber num quadrado de lado x lado (com Pillow, se existir; senão só com o Tk)."""
    if Image is not None:
        try:
            im = Image.open(caminho).convert("RGBA")
            im.thumbnail((lado, lado), Image.LANCZOS)
            return ImageTk.PhotoImage(im)
        except Exception:
            pass
    try:
        img = tk.PhotoImage(file=caminho)
    except TclError:
        return None
    # o Tk só amplia/reduz por razões inteiras: amplia 'a' vezes e depois reduz 'b' vezes
    f = lado / float(max(img.width(), img.height()))
    a, b = min(((a, b) for a in range(1, 5) for b in range(1, 25)),
               key=lambda p: (round(abs(p[0] / p[1] - f) / f, 2), p[0] + p[1]))
    if a > 1:
        img = img.zoom(a, a)
    if b > 1:
        img = img.subsample(b, b)
    return img


NIVEIS_ZOOM = [0.5, 1.0, 2.0]  # pixéis mostrados por unidade da imagem (1.0 = tamanho normal)


def desafio():
    """Mostra a imagem do desafio. Só devolve True depois de os 11 trajados serem encontrados (a clicar neles).
    Zoom: teclas + e -, ou Ctrl + roda do rato."""
    alvos = _posicoes_trajados()
    pasta = os.path.dirname(os.path.abspath(__file__))
    raiz = tk.Tk()
    raiz.title("Onde estão os 11 trajados?")
    try:
        fonte_img = tk.PhotoImage(file=os.path.join(pasta, IMAGEM_DESAFIO))
    except TclError:
        messagebox.showerror("Falta a imagem", "Coloca o ficheiro '%s' na mesma pasta que este programa."
                             % IMAGEM_DESAFIO)
        raiz.destroy()
        return False
    k = fonte_img.width() / float(LARGURA_PUZZLE)  # pixéis da imagem por unidade (2 se tiver o dobro dos pixéis)

    estado = {"ordem": [], "falhas": 0, "ok": False, "nivel": 1, "img": None}
    topo = tk.Frame(raiz)
    topo.pack(side="top", fill="x")
    barra = tk.Label(topo, font=("Arial", 13, "bold"), anchor="w", padx=8, pady=4)
    barra.pack(side="left", fill="x", expand=True)
    mensagem = tk.Label(topo, font=("Arial", 13, "bold"), fg="#8B1E1E", padx=12, pady=4)
    mensagem.pack(side="right")
    quadro = tk.Frame(raiz)
    quadro.pack(side="top", fill="both", expand=True)
    larg = min(int(fonte_img.width() / k), raiz.winfo_screenwidth() - 80)
    alt = min(int(fonte_img.height() / k), raiz.winfo_screenheight() - 180)
    tela = tk.Canvas(quadro, width=larg, height=alt, highlightthickness=0, cursor="crosshair")
    sb_x = tk.Scrollbar(quadro, orient="horizontal", command=tela.xview)
    sb_y = tk.Scrollbar(quadro, orient="vertical", command=tela.yview)
    tela.configure(xscrollcommand=sb_x.set, yscrollcommand=sb_y.set)
    sb_y.pack(side="right", fill="y")
    sb_x.pack(side="bottom", fill="x")
    tela.pack(side="left", fill="both", expand=True)

    membros = []  # (nome, caminho da foto) de cada trajado, pela ordem da lista FOTOS
    for nome in FOTOS:
        membros.append((nome.replace("_", " "), _procurar_foto(pasta, nome)))
    miniaturas = {}

    def miniatura(i):
        nome, caminho_foto = membros[i] if i < len(membros) else ("", None)
        lado = max(16, int(round(LADO_MINIATURA * escala())))
        if (i, lado) not in miniaturas:
            miniaturas[(i, lado)] = _miniatura(caminho_foto, lado) if caminho_foto else None
        return miniaturas[(i, lado)]

    def escala():
        return NIVEIS_ZOOM[estado["nivel"]]

    def imagem_para(e):
        f = e / k
        if f < 0.99:
            n = max(1, int(round(1 / f)))
            return fonte_img.subsample(n, n)
        if f > 1.01:
            n = max(1, int(round(f)))
            return fonte_img.zoom(n, n)
        return fonte_img

    def atualizar_barra():
        barra.config(text="Trajados encontrados: %d / %d      Cliques falhados: %d      Zoom: x%g  "
                          "(teclas + e -, ou Ctrl + roda do rato)"
                          % (len(estado["ordem"]), len(alvos), estado["falhas"], escala()))

    def marcar(i, n):
        e = escala()
        ax, ay, r = [v * e for v in alvos[i]]
        tela.create_oval(ax - r, ay - r, ax + r, ay + r, outline="#D00000", width=max(2, int(round(3 * e))))
        br = max(8, int(round(11 * min(e, 1.5))))
        bx, by = ax + r * 0.5, ay - r * 0.9
        tela.create_oval(bx - br, by - br, bx + br, by + br, fill="#D00000", outline="white", width=2)
        tela.create_text(bx, by, text=str(n), fill="white", font=("Arial", br, "bold"))
        foto = miniatura(i)
        if foto:  # foto pequena por cima do trajado
            base = ay - r - 16
            w, h = foto.width(), foto.height()
            tela.create_rectangle(ax - w / 2 - 2, base - h - 2, ax + w / 2 + 2, base + 2, fill="white",
                                  outline="#D00000", width=2)
            tela.create_image(ax, base, image=foto, anchor="s")

    def redesenhar():
        tela.delete("all")
        estado["img"] = imagem_para(escala())
        tela.create_image(0, 0, image=estado["img"], anchor="nw")
        tela.configure(scrollregion=(0, 0, estado["img"].width(), estado["img"].height()))
        for n, i in enumerate(estado["ordem"], 1):
            marcar(i, n)

    def zoom(passo, ex=None, ey=None):
        novo = estado["nivel"] + passo
        if novo < 0 or novo >= len(NIVEIS_ZOOM):
            return
        if ex is None:  # sem rato: faz zoom ao centro da janela
            ex, ey = tela.winfo_width() / 2.0, tela.winfo_height() / 2.0
        antigo = escala()
        px, py = tela.canvasx(ex) / antigo, tela.canvasy(ey) / antigo  # ponto (em unidades da imagem) a manter no sítio
        estado["nivel"] = novo
        redesenhar()
        e = escala()
        tela.xview_moveto(max(0.0, min(1.0, (px * e - ex) / estado["img"].width())))
        tela.yview_moveto(max(0.0, min(1.0, (py * e - ey) / estado["img"].height())))
        atualizar_barra()

    def clicar(ev):
        e = escala()
        x, y = tela.canvasx(ev.x), tela.canvasy(ev.y)
        for i, (ax, ay, r) in enumerate(alvos):
            if (x / e - ax) ** 2 + (y / e - ay) ** 2 <= r * r:
                if i in estado["ordem"]:
                    return
                estado["ordem"].append(i)
                n = len(estado["ordem"])
                marcar(i, n)
                nome = membros[i][0] if i < len(membros) else "um trajado"
                mensagem.config(text="Encontraste %s" % nome)
                atualizar_barra()
                if n == len(alvos):
                    estado["ok"] = True
                    raiz.update_idletasks()
                    messagebox.showinfo("Parabéns!", "Encontraste os %d trajados! Agora uma última prenda..."
                                        % len(alvos))
                    raiz.destroy()
                return
        estado["falhas"] += 1
        atualizar_barra()
        marca = [tela.create_line(x - 9, y - 9, x + 9, y + 9, fill="#D00000", width=4),
                 tela.create_line(x - 9, y + 9, x + 9, y - 9, fill="#D00000", width=4)]
        raiz.after(700, lambda: [tela.delete(m) for m in marca])

    def roda(ev):
        passo = -1 if (getattr(ev, "num", 0) == 4 or ev.delta > 0) else 1
        if ev.state & 1:  # Shift: anda na horizontal
            tela.xview_scroll(passo * 3, "units")
        else:
            tela.yview_scroll(passo * 3, "units")

    def roda_zoom(ev):
        zoom(1 if (getattr(ev, "num", 0) == 4 or ev.delta > 0) else -1, ev.x, ev.y)

    tela.bind("<Button-1>", clicar)
    tela.bind_all("<MouseWheel>", roda)
    tela.bind_all("<Button-4>", roda)
    tela.bind_all("<Button-5>", roda)
    tela.bind_all("<Control-MouseWheel>", roda_zoom)
    tela.bind_all("<Control-Button-4>", roda_zoom)
    tela.bind_all("<Control-Button-5>", roda_zoom)
    for tecla in ("<plus>", "<KP_Add>", "<equal>"):
        raiz.bind(tecla, lambda ev: zoom(1))
    for tecla in ("<minus>", "<KP_Subtract>"):
        raiz.bind(tecla, lambda ev: zoom(-1))
    redesenhar()
    atualizar_barra()
    raiz.mainloop()
    return estado["ok"]


if __name__ == "__main__":
    try:
        if desafio():
            principal()
    except (turtle.Terminator, TclError):
        pass
