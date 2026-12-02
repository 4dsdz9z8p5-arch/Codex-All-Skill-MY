from manim import *

class Demo(Scene):
    def construct(self):
        circle = Circle(color=BLUE)
        label = Text("Manim", font_size=48)
        self.play(Create(circle), Write(label))
        self.play(circle.animate.shift(RIGHT * 2), label.animate.shift(LEFT * 2))
        self.wait(0.2)
