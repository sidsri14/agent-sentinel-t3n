# -*- coding: utf-8 -*-
"""Build demo slides for the Terminal 3 grant from the verified enclave facts."""
import io, os
from PIL import Image, ImageDraw, ImageFont

OUT = r"D:\job-hunt-usd\agent-sentinel-t3n\demo\slides"
os.makedirs(OUT, exist_ok=True)
W, H = 1280, 720
BG, FG, ACC, MUT = (13, 18, 30), (238, 243, 252), (92, 214, 171), (150, 166, 190)

SLIDES = [
    ("AGENT SENTINEL / T3 BUILD + SCALE", "Travel data the agent cannot read in raw form", "Terminal 3 testnet - verified enclave run"),
    ("THE PROBLEM", "Agents need travel facts, not passports and loyalty numbers in plaintext.", "A leaked key should not expose the customer record."),
    ("THE DESIGN", "Sensitive records live in a scoped enclave map owned by the tenant.", "The agent receives a verified yes/no answer or a delegated action."),
    ("WHAT WAS VERIFIED", "Contract 1154, map z:<tenant>:flight, agent DID b142...482.", "Funded with 10 testnet credits, tx seqNo 24921."),
    ("THE RESULT", "Enclave invocation returned has_passport: true, saved: true.", "Member delegation granted for scoped outbound egress."),
    ("NEXT MILESTONES", "More masked data providers, a delegation/burn dashboard,", "then a reviewed mainnet deployment."),
]

try:
    F1 = ImageFont.truetype("C:/Windows/Fonts/segoeb.ttf", 42)
    F2 = ImageFont.truetype("C:/Windows/Fonts/segoeb.ttf", 28)
    F3 = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 22)
except Exception:
    F1 = F2 = F3 = ImageFont.load_default()

for n, (head, line1, line2) in enumerate(SLIDES, 1):
    im = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 10], fill=ACC)
    d.text((70, 90), "AGENT SENTINEL", font=F3, fill=MUT)
    d.text((70, 150), head, font=F2, fill=ACC)
    d.text((70, 250), line1, font=F1, fill=FG)
    d.text((70, 320), line2, font=F1, fill=FG)
    d.line([70, 440, 1210, 440], fill=(50, 66, 90), width=2)
    d.text((70, 475), "Testnet build. No secrets or production PII committed.", font=F3, fill=MUT)
    d.text((70, 520), "https://github.com/sidsri14/agent-sentinel-t3n", font=F3, fill=MUT)
    d.text((70, 630), "%d / %d" % (n, len(SLIDES)), font=F3, fill=MUT)
    p = os.path.join(OUT, "slide%d.png" % n); im.save(p)
    print(p, os.path.getsize(p))
