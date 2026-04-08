namespace UnoGame.Backend.Models;

public class Transform
{
    public double X { get; set; }
    public double Y { get; set; }
    public double Z { get; set; }
    public double Angle { get; set; }
    public double Scale { get; set; }
}

public class Card
{
    public int Id { get; set; }
    public string? Type { get; set; } // e.g., "y1", "r4", "kc" (wild), "kg" (wild draw 4), null for face down
    public Transform Transform { get; set; } = new();
    public string? Owner { get; set; } // "draw", "dsc" (discard), or player name
    public object? Move { get; set; }
    public DateTime PlayedAt { get; set; }
}