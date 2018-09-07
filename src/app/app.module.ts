import { BrowserModule } from '@angular/platform-browser';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { AppComponent } from './app.component';
import { QuoteComponent } from './quote/quote.component';
import { ClippingsComponent } from './clippings/clippings.component';
import { QuoteListComponent } from './quote-list/quote-list.component';
import { BookOverviewComponent } from './book-overview/book-overview.component';

const appRoutes: Routes = [
  {
    path: 'books',
    component: BookOverviewComponent,
    data: { title: 'Book List' }
  },
  { path: '',
    redirectTo: '/books',
    pathMatch: 'full'
  }
];

@NgModule({
  declarations: [
    AppComponent,
    QuoteComponent,
    ClippingsComponent,
    QuoteListComponent,
    BookOverviewComponent
  ],
  imports: [
    BrowserModule,
    RouterModule.forRoot(
      appRoutes,
      { enableTracing: true } // <-- debugging purposes only
    )
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
