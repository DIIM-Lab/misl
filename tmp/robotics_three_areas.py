from pathlib import Path
import re
root=Path(r'D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites'); p=root/'robotics/index.html'; s=p.read_text(encoding='utf-8')
start=s.index('    <section class="hub-research" id="research"');end=s.index('    <section class="hub-contact" id="contact">',start)
if not (root/'assets/images/robotics-aerial.jpg').is_file(): raise SystemExit('Missing aerial image')
arrow='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>'
def card(title,desc,img,link=None,label='Explore project'):
 tail='<a class="hub-card__link" href="'+link+'">'+label+' '+arrow+'</a>' if link else '<span class="hub-card__note">Research area</span>'
 return '<article class="hub-card"><img class="dt-card-background" src="'+img+'" alt="" loading="lazy" /><h3>'+title+'</h3><p>'+desc+'</p>'+tail+'</article>'
area=card('Human–Robot Collaboration and Manipulation','Exploring trust, human guidance, grasping, and shared robotic tasks.','../assets/images/robotics-collaboration.jpg','#human-robot-projects','View projects')+card('Intelligent Robotic Assembly and Disassembly','Developing perception, robotic disassembly, and intelligent assembly guidance.','../assets/images/robotics-disassembly.jpg','#assembly-disassembly-projects','View projects')+card('Aerial Robotics and Autonomous Systems','Exploring aerial perception, navigation, monitoring, and autonomous flight.','../assets/images/robotics-aerial.jpg')
trust=card('Trust-Aware Collaboration','A digital twin framework for mutual trust between people and robots.','../projects/trust-aware-collaboration/images/trust/hero.png','../projects/trust-aware-collaboration/')
disassembly=card('Screw Detection and Localization','Vision-based detection and localization of fasteners for robotic disassembly.','../projects/screw-detection-localization/images/screw-detection-study.png','../projects/screw-detection-localization/')
assembly=card('AI for Assembly Instruction','Object recognition as a foundation for interactive assembly guidance and progress monitoring.','../projects/ai-assembly-instruction/images/ai-assembly-instruction/ensemble-detection.png','../projects/ai-assembly-instruction/')
section='''    <section class="hub-research" id="research" aria-labelledby="research-title"><div class="hub-wrap"><div class="hub-section-heading"><div><p class="hub-kicker">OUR RESEARCH</p><h2 id="research-title">Three connected directions.</h2></div><p>Our work connects people, intelligent robotic systems, and autonomous platforms across applications.</p></div><div class="hub-grid">'''+area+'''</div></div></section>
    <section class="hub-research" id="human-robot-projects"><div class="hub-wrap"><div class="hub-section-heading"><div><p class="hub-kicker">HUMAN–ROBOT COLLABORATION AND MANIPULATION</p><h2>Projects and studies.</h2></div><p>Explore research on trust, collaboration, and human-guided manipulation.</p></div><div class="hub-grid">'''+trust+'''</div></div></section>
    <section class="hub-research" id="assembly-disassembly-projects"><span id="disassembly-projects"></span><span id="assembly-projects"></span><div class="hub-wrap"><div class="hub-section-heading"><div><p class="hub-kicker">INTELLIGENT ROBOTIC ASSEMBLY AND DISASSEMBLY</p><h2>Projects and studies.</h2></div><p>Explore perception and guidance for robotic assembly and disassembly.</p></div><div class="hub-grid">'''+disassembly+assembly+'''</div></div></section>
'''
s=s[:start]+section+s[end:]
s=s.replace('We explore how robots perceive, assist, and work with people across assembly and disassembly.','We explore how robotic systems perceive, collaborate, manipulate, and operate autonomously on the ground and in the air.')
s=s.replace('Explore MIS Lab research in human–robot collaboration, robotic disassembly, assembly instruction, and human-guided manipulation.','Explore MIS Lab research in human–robot collaboration, intelligent assembly and disassembly, and aerial robotics.')
p.write_text(s,encoding='utf-8'); print('Reorganized robotics hub into three areas.')
