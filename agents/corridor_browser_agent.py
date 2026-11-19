"""
corridor_browser_agent.py
Google ADK + Playwright Python script using PlaywrightComputerUseToolset
Extracts Chennai/Coimbatore metal scrap benchmarks (SS316, Cast Iron Grade 250, EN8 HMS, Aluminum Die-Cast, Copper)
and Chennai-Hosur SIPCOT/SIDCO discrete manufacturing prospects as strict JSON.
"""

import asyncio
import json
from google.genai import types
from google.adk.agents import Agent
from google.adk.toolsets.playwright import PlaywrightComputerUseToolset


async def run_corridor_extraction():
    playwright_toolset = PlaywrightComputerUseToolset()
    
    agent = Agent(
        model="gemini-2.5-flash",
        instructions="""
        You are a corridor browser extraction agent for Tamil Nadu industrial clusters.
        1. Extract Chennai/Coimbatore metal scrap market benchmarks for:
           - SS316
           - Cast Iron Grade 250
           - EN8 HMS
           - Aluminum Die-Cast
           - Copper
        2. Extract Chennai-Hosur SIPCOT/SIDCO discrete manufacturing prospects.
        3. Output strict JSON matching the required schema with no extra commentary.
        """,
        tools=playwright_toolset.get_tools()
    )
    
    prompt = """
    Extract current metal scrap benchmarks (INR/kg) for Chennai & Coimbatore:
    - SS316
    - Cast Iron Grade 250
    - EN8 HMS
    - Aluminum Die-Cast
    - Copper
    
    And extract target discrete manufacturing prospects along the Chennai-Hosur industrial corridor (SIPCOT/SIDCO).
    Return strict JSON with keys 'scrap_benchmarks' and 'prospects'.
    """
    
    result = await agent.run_async(prompt)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    asyncio.run(run_corridor_extraction())
