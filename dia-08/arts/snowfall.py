import random


class Neve:
    def __init__(self):
        self.random = random.Random()
        self.size = None
        self.particles = []

    def advance(self, width, height):
        size = (width, height)
        count = max(8, min(80, width // 2))
        if size != self.size:
            self.size = size
            self.particles = [
                (self.random.randrange(width), 0, self.random.uniform(0.45, 1.3))
                for _ in range(count)
            ]

        flakes = []
        updated = []
        symbols = (".", "*", "+")
        for x, y, speed in self.particles:
            y += speed
            if y >= height:
                x = self.random.randrange(width)
                y = 0
                speed = self.random.uniform(0.45, 1.3)
            updated.append((x, y, speed))
            flakes.append((x, int(y), self.random.choice(symbols)))
        self.particles = updated
        return flakes


# Nome antigo mantido para compatibilidade.
Snowfall = Neve
